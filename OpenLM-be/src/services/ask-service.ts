import { getLocationLabel } from "./document-extractor";
import { getChunksByProject, getDocumentById, ChunkRecord } from "./storage";
import {
  fuseHybrid,
  getSummaryFallbackChunks,
  isSummaryQuery,
  rankBySemantic,
  scoreLexical,
  ScoredChunk,
} from "./retriever";
import { embeddingsEnabled, embedQuery } from "./embeddings";
import { callAiProvider, AiMessage } from "./ai-provider";

const MIN_RELEVANCE_SCORE = parseFloat(
  process.env.MIN_RELEVANCE_SCORE || "0.05"
);
const MAX_CONTEXT_CHUNKS = parseInt(
  process.env.MAX_CONTEXT_CHUNKS || "8",
  10
);
// When the best lexical hit already contains at least this fraction of the
// query terms, keyword search is trusted and the semantic (embedding) call is
// skipped — saving an API round-trip. Below it, a query embedding is requested
// to rescue recall for vocabulary the keywords missed.
const SEMANTIC_TRIGGER_COVERAGE = parseFloat(
  process.env.SEMANTIC_TRIGGER_COVERAGE || "0.8"
);
const SEMANTIC_WEIGHT = parseFloat(process.env.SEMANTIC_WEIGHT || "0.6");
// Neighbour expansion: pull ±N adjacent passages around the strongest hits so
// facts split across a chunk boundary (flattened tables, schedule rows) are
// reunited. 0 disables it.
const NEIGHBOR_RADIUS = parseInt(process.env.NEIGHBOR_RADIUS || "1", 10);
const NEIGHBOR_PARENTS = parseInt(process.env.NEIGHBOR_PARENTS || "3", 10);

export interface AskResult {
  status: "answered" | "blocked" | "error";
  answer: string;
  sources: SourceReference[];
}

export interface SourceReference {
  documentId: string;
  documentName: string;
  pageNumber: number;
  locationLabel: string;
  chunkId: string;
  score: number;
  /** Exact text the AI was given for this source — cached client-side so the
   *  user can inspect the referenced passage without another AI call. */
  content: string;
}

/**
 * Orchestrates the ask flow:
 * 1. Retrieve relevant chunks from the project
 * 2. Apply relevance gate — block if no chunks pass
 * 3. Build prompt with context
 * 4. Call AI provider
 * 5. Return structured response with sources
 */
export async function askQuestion(
  projectId: string,
  question: string
): Promise<AskResult> {
  // 1. Get all chunks for the project
  const allChunks = await getChunksByProject(projectId);

  if (allChunks.length === 0) {
    return {
      status: "blocked",
      answer:
        "No documents have been uploaded to this project yet. Please upload documents before asking questions.",
      sources: [],
    };
  }

  // 2. Retrieve relevant chunks (tiered: keyword first, semantic only if weak)
  const scoredChunks = await selectChunks(question, allChunks);

  const summaryFallback = isSummaryQuery(question)
    ? getSummaryFallbackChunks(allChunks, Math.min(MAX_CONTEXT_CHUNKS, 4))
    : [];
  const ranked = scoredChunks.length > 0 ? scoredChunks : summaryFallback;
  // Reconnect content split across chunk boundaries (e.g. a schedule table row
  // whose week number sits in the neighbouring chunk) by pulling in adjacent
  // passages, then reading-order them so the model sees them in sequence.
  const expanded = expandWithNeighbors(ranked, allChunks);
  // Collapse passages from the same page into one source, so the model sees a
  // contiguous page region and the UI shows one citation card per page instead
  // of several near-duplicate "Page N" chips.
  const finalChunks = mergeByPage(expanded);

  // 3. Relevance gate
  if (finalChunks.length === 0) {
    console.log(
      `🚫 Relevance gate: no chunks passed threshold (${MIN_RELEVANCE_SCORE})`
    );
    return {
      status: "blocked",
      answer:
        "I could not find enough relevant information in the uploaded documents to answer your question. Please try rephrasing your question or upload more relevant documents.",
      sources: [],
    };
  }

  console.log(
    `📚 Found ${finalChunks.length} relevant chunks (top score: ${finalChunks[0].score.toFixed(4)})`
  );

  // 4. Build sources
  const sources = await buildSources(finalChunks);

  // 5. Build context and prompt
  const context = buildContext(finalChunks);
  const messages = buildMessages(question, context);

  // 6. Call AI
  try {
    const aiResponse = await callAiProvider(messages, { temperature: 0.35 });

    return {
      status: "answered",
      answer: aiResponse.content,
      sources,
    };
  } catch (error) {
    console.error("AI provider error:", error);
    return {
      status: "error",
      answer: "An error occurred while generating the answer. Please try again.",
      sources: [],
    };
  }
}

/**
 * Tiered retrieval to keep semantic API usage low:
 *  1. Score all chunks with keyword search (BM25 — free, local).
 *  2. If the top hit already covers most query terms, use keyword results.
 *  3. Otherwise embed the query once and fuse semantic + keyword scores so
 *     synonyms/numeral variants the keywords missed can still surface.
 */
async function selectChunks(
  question: string,
  allChunks: ChunkRecord[]
): Promise<ScoredChunk[]> {
  const lexical = scoreLexical(question, allChunks).sort(
    (a, b) => b.score - a.score
  );
  const bestCoverage = lexical[0]?.coverage ?? 0;
  const lexicalTop = lexical
    .filter((s) => s.score >= MIN_RELEVANCE_SCORE)
    .slice(0, MAX_CONTEXT_CHUNKS);

  const hasEmbeddings = allChunks.some(
    (c) => Array.isArray(c.embedding) && c.embedding.length
  );
  const lexicalIsStrong =
    lexicalTop.length > 0 && bestCoverage >= SEMANTIC_TRIGGER_COVERAGE;

  // Trust keyword search — skip the embedding call to save tokens/credits.
  if (lexicalIsStrong || !embeddingsEnabled() || !hasEmbeddings) {
    if (lexicalIsStrong) {
      console.log(
        `🔎 Lexical path (coverage ${(bestCoverage * 100).toFixed(0)}%) — semantic call skipped`
      );
    }
    if (lexicalTop.length > 0) return lexicalTop;
    // Weak keyword scores but no semantic option: keep best positive matches.
    return lexical.filter((s) => s.score > 0).slice(0, MAX_CONTEXT_CHUNKS);
  }

  // Lexical weak → spend one embedding call and fuse.
  try {
    console.log(
      `🧠 Semantic path (lexical coverage ${(bestCoverage * 100).toFixed(0)}%) — embedding query`
    );
    const queryVector = await embedQuery(question);
    const semantic = rankBySemantic(queryVector, allChunks);
    const fused = fuseHybrid(
      lexical,
      semantic,
      MAX_CONTEXT_CHUNKS,
      SEMANTIC_WEIGHT
    );
    if (fused.length > 0) return fused;
  } catch (error) {
    console.error("Semantic retrieval failed, using lexical fallback:", error);
  }

  if (lexicalTop.length > 0) return lexicalTop;
  return lexical.filter((s) => s.score > 0).slice(0, MAX_CONTEXT_CHUNKS);
}

/**
 * Add the immediate neighbours (by chunkIndex, same document) of the top
 * `NEIGHBOR_PARENTS` selected chunks, then return everything in reading order.
 * Reading order lets the model follow, e.g., "9 Tema 5 Machine Learning" →
 * "Presentación del avance 2" even when they were chunked apart.
 */
function expandWithNeighbors(
  ranked: ScoredChunk[],
  allChunks: ChunkRecord[]
): ScoredChunk[] {
  if (ranked.length === 0) return ranked;
  if (NEIGHBOR_RADIUS <= 0 || NEIGHBOR_PARENTS <= 0) return ranked;

  const byDocIndex = new Map<string, ChunkRecord>();
  for (const c of allChunks) byDocIndex.set(`${c.documentId}:${c.chunkIndex}`, c);

  const picked = new Map<string, ScoredChunk>();
  for (const sc of ranked) picked.set(sc.chunk.id, sc);

  ranked.slice(0, NEIGHBOR_PARENTS).forEach((sc) => {
    for (let d = 1; d <= NEIGHBOR_RADIUS; d++) {
      for (const idx of [sc.chunk.chunkIndex - d, sc.chunk.chunkIndex + d]) {
        const neighbor = byDocIndex.get(`${sc.chunk.documentId}:${idx}`);
        if (neighbor && !picked.has(neighbor.id)) {
          // Slightly below its parent so it never outranks a real hit.
          picked.set(neighbor.id, { chunk: neighbor, score: sc.score * 0.5 });
        }
      }
    }
  });

  return [...picked.values()].sort((a, b) => {
    if (a.chunk.documentId !== b.chunk.documentId) {
      return a.chunk.documentId.localeCompare(b.chunk.documentId);
    }
    return a.chunk.chunkIndex - b.chunk.chunkIndex;
  });
}

/**
 * Merge reading-ordered chunks that share a document + page into a single
 * ScoredChunk. Passage contents are concatenated in order (with light overlap
 * trimming) and the group keeps the strongest score. Keeps citation indices
 * aligned between the prompt context and the source cards.
 */
function mergeByPage(chunks: ScoredChunk[]): ScoredChunk[] {
  const groups: Array<{ key: string; members: ScoredChunk[] }> = [];
  const byKey = new Map<string, { key: string; members: ScoredChunk[] }>();

  for (const sc of chunks) {
    const key = `${sc.chunk.documentId}:${sc.chunk.pageNumber}`;
    let group = byKey.get(key);
    if (!group) {
      group = { key, members: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    group.members.push(sc);
  }

  return groups.map(({ members }) => {
    const ordered = members
      .slice()
      .sort((a, b) => a.chunk.chunkIndex - b.chunk.chunkIndex);
    const best = members.reduce((a, b) => (b.score > a.score ? b : a));

    let content = "";
    for (const { chunk } of ordered) {
      content = content ? mergeText(content, chunk.content) : chunk.content;
    }

    return {
      chunk: { ...best.chunk, content },
      score: best.score,
      coverage: best.coverage,
    };
  });
}

/** Append `next` to `acc`, dropping the longest prefix of `next` that already
 *  ends `acc` (removes the overlap the chunker intentionally duplicated). */
function mergeText(acc: string, next: string): string {
  const max = Math.min(acc.length, next.length, 200);
  for (let n = max; n > 12; n--) {
    if (acc.slice(acc.length - n) === next.slice(0, n)) {
      return acc + next.slice(n);
    }
  }
  return `${acc} ${next}`;
}

async function buildSources(
  scoredChunks: ScoredChunk[]
): Promise<SourceReference[]> {
  const sources: SourceReference[] = [];
  const docCache = new Map<string, string>();

  for (const { chunk, score } of scoredChunks) {
    let docName = docCache.get(chunk.documentId);
    if (!docName) {
      const doc = await getDocumentById(chunk.documentId);
      docName = doc?.name || "Unknown Document";
      docCache.set(chunk.documentId, docName);
    }

    sources.push({
      documentId: chunk.documentId,
      documentName: docName,
      pageNumber: chunk.pageNumber,
      locationLabel: getLocationLabel(chunk.pageNumber, chunk.locationLabel),
      chunkId: chunk.id,
      score: Math.round(score * 10000) / 10000,
      content: chunk.content,
    });
  }

  return sources;
}

function buildContext(scoredChunks: ScoredChunk[]): string {
  return scoredChunks
    .map(
      ({ chunk }, i) =>
        `[Source ${i + 1} - ${getLocationLabel(
          chunk.pageNumber,
          chunk.locationLabel
        )}]\n${chunk.content}`
    )
    .join("\n\n---\n\n");
}

function buildMessages(question: string, context: string): AiMessage[] {
  const systemPrompt = `You are a helpful document assistant. You answer questions ONLY based on the provided document context.

RULES:
1. Only use information from the provided context to answer questions.
2. Answer directly and lead with the concrete answer. When the context states a specific value (a week number, date, percentage, name, or figure), state that value explicitly in the first sentence.
3. The context may come from a flattened table or schedule where a row's label (e.g. a week number like "9" or "10", or a "Tema N" heading) appears just before its activities. Use that adjacent structure to connect a value to its item.
4. Cite the source you used, e.g. [Source 3 - Page 26]. Cite once per fact — do not repeat the same caveat.
5. Be concise. Do NOT hedge repeatedly or restate that information is missing more than once.
6. If the context truly lacks the answer, say so in one sentence and stop.
7. Do NOT make up information that is not in the context.
8. Answer in the same language as the question.`;

  const userPrompt = `Context from uploaded documents:

${context}

---

Question: ${question}`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
}
