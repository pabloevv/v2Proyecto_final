#!/usr/bin/env python3
"""Evaluación reproducible de recuperación y respuesta de OpenLM.

No modifica el corpus. Lee storage/db.json, usa los embeddings almacenados,
calcula un embedding por consulta con NVIDIA NIM y consulta el endpoint /ask.
Produce resultados JSON y CSV bajo evaluation/results/.
"""

import argparse
import csv
import json
import math
import os
import re
import statistics
import time
import unicodedata
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
EVAL_DIR = Path(__file__).resolve().parent
K = 5
BM25_K1 = 1.5
BM25_B = 0.75
SEMANTIC_WEIGHT = 0.6

STOP_WORDS = set("""
a an the and or but in on at to for of with by from is are was were be been
being have has had do does did will would could should may might shall can
need must it its this that these those i me my we our you your he him his she
her they them their what which who whom where when why how not no nor if then
than so as up out about into over after above below between under just also
very too only el la los las un una unos unas de del en con por para es son fue
ser esta como mas pero sus le ya se que hay este estos estas documento documentos
""".split())

ROMAN = {
    "ii": 2, "iii": 3, "iv": 4, "vi": 6, "vii": 7, "viii": 8,
    "ix": 9, "xi": 11, "xii": 12, "xiii": 13, "xiv": 14, "xv": 15,
}


def load_env(path):
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        raw = raw.strip()
        if not raw or raw.startswith("#") or "=" not in raw:
            continue
        key, value = raw.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def fold(text):
    return "".join(
        c for c in unicodedata.normalize("NFD", text.lower())
        if unicodedata.category(c) != "Mn"
    )


def tokens(text):
    result = []
    for token in re.sub(r"[^\w\s]", " ", fold(text)).split():
        if token.isdigit() and 1 <= int(token) <= 99:
            token = f"num{int(token)}"
        elif token in ROMAN:
            token = f"num{ROMAN[token]}"
        if len(token) > 1 and token not in STOP_WORDS:
            result.append(token)
    return result


def lexical_scores(query, chunks):
    query_terms = list(dict.fromkeys(tokens(query)))
    docs = [tokens(c["content"]) for c in chunks]
    avgdl = sum(map(len, docs)) / len(docs) if docs else 1
    idf = {}
    for term in query_terms:
        df = sum(term in doc for doc in docs)
        idf[term] = math.log(1 + (len(docs) - df + 0.5) / (df + 0.5))
    scored = []
    for chunk, doc_tokens in zip(chunks, docs):
        counts = Counter(doc_tokens)
        dl = len(doc_tokens) or 1
        score = 0.0
        for term in query_terms:
            tf = counts.get(term, 0)
            if not tf:
                continue
            score += idf[term] * (tf * (BM25_K1 + 1)) / (
                tf + BM25_K1 * (1 - BM25_B + BM25_B * dl / avgdl)
            )
        scored.append((chunk, score))
    return sorted(scored, key=lambda item: item[1], reverse=True)


def cosine(a, b):
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na and nb else 0.0


def normalize(scored):
    if not scored:
        return {}
    values = [score for _, score in scored]
    lo, hi = min(values), max(values)
    if hi == lo:
        return {chunk["id"]: (1.0 if score > 0 else 0.0) for chunk, score in scored}
    return {chunk["id"]: (score - lo) / (hi - lo) for chunk, score in scored}


def fuse(lexical, semantic, chunks_by_id):
    lex_norm, sem_norm = normalize(lexical), normalize(semantic)
    ids = set(lex_norm) | set(sem_norm)
    fused = [
        (
            chunks_by_id[chunk_id],
            (1 - SEMANTIC_WEIGHT) * lex_norm.get(chunk_id, 0)
            + SEMANTIC_WEIGHT * sem_norm.get(chunk_id, 0),
        )
        for chunk_id in ids
    ]
    return sorted(fused, key=lambda item: item[1], reverse=True)


def add_neighbors(scored, all_chunks, parent_count=3, radius=1):
    lookup = {(c["documentId"], c["chunkIndex"]): c for c in all_chunks}
    picked = {c["id"]: (c, score) for c, score in scored}
    for chunk, score in scored[:parent_count]:
        for delta in range(1, radius + 1):
            for index in (chunk["chunkIndex"] - delta, chunk["chunkIndex"] + delta):
                neighbor = lookup.get((chunk["documentId"], index))
                if neighbor and neighbor["id"] not in picked:
                    picked[neighbor["id"]] = (neighbor, score * 0.5)
    return sorted(picked.values(), key=lambda item: item[1], reverse=True)


def post_json(url, payload, headers=None, timeout=120):
    data = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        url, data=data, method="POST",
        headers={"Content-Type": "application/json", **(headers or {})},
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def query_embeddings(questions):
    token = (
        os.getenv("NVIDIA_API_KEY") or os.getenv("NVIDIA_API_TOKEN")
        or os.getenv("AI_MODEL_TOKEN")
    )
    if not token:
        raise RuntimeError("No se configuró NVIDIA_API_KEY")
    base = os.getenv("NVIDIA_BASE_URL", "https://integrate.api.nvidia.com/v1")
    model = os.getenv("NVIDIA_EMBED_MODEL", "nvidia/nv-embedqa-e5-v5")
    result = post_json(
        f"{base}/embeddings",
        {
            "input": questions,
            "model": model,
            "input_type": "query",
            "encoding_format": "float",
            "truncate": "END",
        },
        {"Authorization": f"Bearer {token}", "Accept": "application/json"},
    )
    rows = sorted(result.get("data", []), key=lambda row: row["index"])
    if len(rows) != len(questions):
        raise RuntimeError(f"Embeddings esperados: {len(questions)}; recibidos: {len(rows)}")
    return [row["embedding"] for row in rows], model


def retrieval_metrics(scored, item, documents_by_id, all_project_chunks):
    top = scored[:K]
    gold_pages = set(item["goldPages"])
    gold_doc = item["goldDocument"]

    def relevant(chunk):
        doc = documents_by_id[chunk["documentId"]]
        return doc["name"] == gold_doc and chunk["pageNumber"] in gold_pages

    relevant_total = sum(relevant(c) for c in all_project_chunks)
    hits = [relevant(chunk) for chunk, _ in top]
    precision = sum(hits) / K
    recall = sum(hits) / relevant_total if relevant_total else 0
    first = next((i + 1 for i, value in enumerate(hits) if value), None)
    return {
        "precision_at_5": precision,
        "recall_at_5": recall,
        "mrr": 1 / first if first else 0,
        "hit_at_5": 1 if first else 0,
        "top": [
            {
                "document": documents_by_id[c["documentId"]]["name"],
                "page": c["pageNumber"],
                "chunkId": c["id"],
                "score": round(score, 6),
                "relevant": relevant(c),
            }
            for c, score in top
        ],
    }


def groups_present(text, groups):
    normalized = fold(text)
    return all(any(fold(option) in normalized for option in group) for group in groups)


def is_controlled_rejection(status, answer):
    """Reconoce bloqueo de backend o negativa explícita del modelo fundamentado."""
    if status == "blocked":
        return True
    normalized = fold(answer)
    markers = [
        "no se menciona", "no se encuentra informacion", "no se proporciona informacion",
        "no hay informacion", "no se puede encontrar", "no contiene", "contexto proporcionado",
        "documentos cargados no contienen", "informacion insuficiente",
    ]
    return any(marker in normalized for marker in markers)


def percentile(values, fraction):
    if not values:
        return 0.0
    ordered = sorted(values)
    index = (len(ordered) - 1) * fraction
    lower, upper = math.floor(index), math.ceil(index)
    if lower == upper:
        return ordered[lower]
    return ordered[lower] + (ordered[upper] - ordered[lower]) * (index - lower)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--api-base", default="http://172.30.160.1:4000")
    parser.add_argument("--skip-end-to-end", action="store_true")
    args = parser.parse_args()
    load_env(ROOT / ".env")

    dataset = json.loads((EVAL_DIR / "dataset.json").read_text(encoding="utf-8"))
    db = json.loads((ROOT / "storage/db.json").read_text(encoding="utf-8"))
    documents = {d["id"]: d for d in db["documents"]}
    chunks_by_project = defaultdict(list)
    for chunk in db["chunks"]:
        chunks_by_project[chunk["projectId"]].append(chunk)
    chunks_by_id = {c["id"]: c for c in db["chunks"]}
    answerable = [item for item in dataset if item["category"] == "answerable"]
    vectors, embedding_model = query_embeddings([x["question"] for x in answerable])

    methods = ["bm25", "semantic", "hybrid", "hybrid_neighbors"]
    retrieval_rows = []
    per_case = {}
    for item, query_vector in zip(answerable, vectors):
        chunks = chunks_by_project[item["projectId"]]
        lexical = lexical_scores(item["question"], chunks)
        semantic = sorted(
            [(c, cosine(query_vector, c.get("embedding"))) for c in chunks],
            key=lambda row: row[1], reverse=True,
        )
        hybrid = fuse(lexical, semantic, chunks_by_id)
        candidates = {
            "bm25": lexical,
            "semantic": semantic,
            "hybrid": hybrid,
            "hybrid_neighbors": add_neighbors(hybrid, chunks),
        }
        per_case[item["id"]] = {"retrieval": {}}
        for method in methods:
            metrics = retrieval_metrics(candidates[method], item, documents, chunks)
            per_case[item["id"]]["retrieval"][method] = metrics
            retrieval_rows.append({"case": item["id"], "method": method, **{k: metrics[k] for k in ("precision_at_5", "recall_at_5", "mrr", "hit_at_5")}})

    end_to_end = []
    if not args.skip_end_to_end:
        for number, item in enumerate(dataset, 1):
            started = time.perf_counter()
            try:
                result = post_json(
                    f"{args.api_base}/api/projects/{item['projectId']}/ask",
                    {"question": item["question"]},
                    timeout=180,
                )
                error = None
            except Exception as exc:
                result = {"status": "error", "answer": "", "sources": []}
                error = str(exc)
            latency = time.perf_counter() - started
            sources = result.get("sources") or []
            row = {
                "case": item["id"],
                "category": item["category"],
                "question": item["question"],
                "status": result.get("status", "error"),
                "answer": result.get("answer", ""),
                "latency_seconds": round(latency, 3),
                "sources": sources,
                "error": error,
            }
            if item["category"] == "answerable":
                gold_pages = set(item["goldPages"])
                row["factual_correct"] = groups_present(row["answer"], item["expectedGroups"])
                row["citation_correct"] = any(
                    source.get("documentName") == item["goldDocument"]
                    and source.get("pageNumber") in gold_pages
                    for source in sources
                )
                evidence = " ".join(source.get("content", "") for source in sources)
                row["evidence_supports_key_facts"] = groups_present(
                    evidence, item.get("evidenceGroups", item["expectedGroups"])
                )
                row["grounded_key_facts"] = bool(
                    row["factual_correct"] and row["citation_correct"]
                    and row["evidence_supports_key_facts"]
                )
            else:
                row["correct_block"] = row["status"] == item["expectedStatus"]
                row["controlled_rejection"] = is_controlled_rejection(row["status"], row["answer"])
            end_to_end.append(row)
            print(f"[{number:02}/{len(dataset)}] {item['id']}: {row['status']} {latency:.2f}s", flush=True)

    comparison = {}
    for method in methods:
        rows = [row for row in retrieval_rows if row["method"] == method]
        comparison[method] = {
            key: sum(row[key] for row in rows) / len(rows)
            for key in ("precision_at_5", "recall_at_5", "mrr", "hit_at_5")
        }

    answer_rows = [row for row in end_to_end if row["category"] == "answerable"]
    ood_rows = [row for row in end_to_end if row["category"] == "out_of_domain"]
    latencies = [row["latency_seconds"] for row in end_to_end]
    end_summary = {}
    if end_to_end:
        end_summary = {
            "answerable_cases": len(answer_rows),
            "out_of_domain_cases": len(ood_rows),
            "factual_accuracy": sum(row.get("factual_correct", False) for row in answer_rows) / len(answer_rows),
            "citation_accuracy": sum(row.get("citation_correct", False) for row in answer_rows) / len(answer_rows),
            "grounded_key_facts": sum(row.get("grounded_key_facts", False) for row in answer_rows) / len(answer_rows),
            "correct_block_rate": sum(row.get("correct_block", False) for row in ood_rows) / len(ood_rows),
            "controlled_out_of_domain_rate": sum(row.get("controlled_rejection", False) for row in ood_rows) / len(ood_rows),
            "error_rate": sum(row["status"] == "error" for row in end_to_end) / len(end_to_end),
            "latency_mean_seconds": statistics.mean(latencies),
            "latency_median_seconds": statistics.median(latencies),
            "latency_p95_seconds": percentile(latencies, 0.95),
        }

    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset_cases": len(dataset),
        "answerable_cases": len(answerable),
        "embedding_model": embedding_model,
        "k": K,
        "retrieval_comparison": comparison,
        "end_to_end": end_summary,
    }
    result = {"summary": summary, "cases": per_case, "end_to_end_cases": end_to_end}
    results_dir = EVAL_DIR / "results"
    results_dir.mkdir(exist_ok=True)
    (results_dir / "evaluation_results.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (results_dir / "evaluation_summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    with (results_dir / "retrieval_metrics.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["case", "method", "precision_at_5", "recall_at_5", "mrr", "hit_at_5"])
        writer.writeheader(); writer.writerows(retrieval_rows)
    with (results_dir / "end_to_end_metrics.csv").open("w", newline="", encoding="utf-8") as handle:
        fields = ["case", "category", "status", "latency_seconds", "factual_correct", "citation_correct", "evidence_supports_key_facts", "grounded_key_facts", "correct_block", "controlled_rejection", "error"]
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        writer.writeheader(); writer.writerows(end_to_end)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
