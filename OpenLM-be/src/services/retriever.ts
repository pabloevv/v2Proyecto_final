import { ChunkRecord } from "./storage";
import { cosineSimilarity } from "./embeddings";

export interface ScoredChunk {
  chunk: ChunkRecord;
  score: number;
  /** Fraction of distinct query terms present in this chunk (0..1). */
  coverage?: number;
}

// BM25 ranking parameters.
const BM25_K1 = 1.5;
const BM25_B = 0.75;

/**
 * BM25 keyword retrieval with accent folding and roman/arabic numeral folding
 * ("avance II" matches "avance 2"). Returns the strongest chunks for a query.
 */
export function retrieveRelevantChunks(
  query: string,
  chunks: ChunkRecord[],
  maxChunks: number,
  minScore: number
): ScoredChunk[] {
  const scored = scoreLexical(query, chunks);
  if (scored.length === 0) return [];

  const sorted = scored.sort((a, b) => b.score - a.score);
  const filtered = sorted
    .filter((s) => s.score >= minScore)
    .slice(0, maxChunks);

  if (filtered.length > 0) return filtered;

  // Fallback: keep the strongest positive matches instead of hard-blocking.
  const positiveMatches = sorted
    .filter((s) => s.score > 0)
    .slice(0, Math.min(maxChunks, 4));

  return positiveMatches;
}

/**
 * Score every chunk against the query with BM25. Exposed so the ask flow can
 * fuse these lexical scores with semantic scores. Coverage is attached for
 * confidence gating (deciding whether a semantic pass is worthwhile).
 */
export function scoreLexical(
  query: string,
  chunks: ChunkRecord[]
): ScoredChunk[] {
  if (chunks.length === 0) return [];

  const queryTerms = tokenize(query);
  if (queryTerms.length === 0) return [];
  const uniqueQueryTerms = [...new Set(queryTerms)];

  const tokenizedChunks = chunks.map((chunk) => tokenize(chunk.content));
  const avgDl =
    tokenizedChunks.reduce((sum, t) => sum + t.length, 0) /
      tokenizedChunks.length || 1;

  const idf = computeIDF(uniqueQueryTerms, tokenizedChunks);

  return chunks.map((chunk, i) => {
    const tokens = tokenizedChunks[i];
    const { score, coverage } = bm25Score(
      uniqueQueryTerms,
      tokens,
      idf,
      avgDl
    );
    return { chunk, score, coverage };
  });
}

/** Cosine-similarity ranking over chunks that carry an embedding vector. */
export function rankBySemantic(
  queryVector: number[],
  chunks: ChunkRecord[]
): ScoredChunk[] {
  return chunks
    .filter((chunk) => Array.isArray(chunk.embedding) && chunk.embedding.length)
    .map((chunk) => ({
      chunk,
      score: cosineSimilarity(queryVector, chunk.embedding as number[]),
    }));
}

/**
 * Fuse lexical and semantic scores. Each list is min-max normalized to [0,1]
 * across its candidates, then combined with the given weights. Chunks appearing
 * in only one list still compete on that side.
 */
export function fuseHybrid(
  lexical: ScoredChunk[],
  semantic: ScoredChunk[],
  maxChunks: number,
  semanticWeight: number
): ScoredChunk[] {
  const lexNorm = normalizeScores(lexical);
  const semNorm = normalizeScores(semantic);
  const lexWeight = 1 - semanticWeight;

  const merged = new Map<
    string,
    { chunk: ChunkRecord; score: number; coverage?: number }
  >();

  for (const { chunk, norm, coverage } of lexNorm) {
    merged.set(chunk.id, {
      chunk,
      score: norm * lexWeight,
      coverage,
    });
  }
  for (const { chunk, norm } of semNorm) {
    const existing = merged.get(chunk.id);
    if (existing) existing.score += norm * semanticWeight;
    else merged.set(chunk.id, { chunk, score: norm * semanticWeight });
  }

  return [...merged.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, maxChunks);
}

function normalizeScores(
  scored: ScoredChunk[]
): Array<{ chunk: ChunkRecord; norm: number; coverage?: number }> {
  if (scored.length === 0) return [];
  const values = scored.map((s) => s.score);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;
  return scored.map((s) => ({
    chunk: s.chunk,
    coverage: s.coverage,
    norm: range > 0 ? (s.score - min) / range : s.score > 0 ? 1 : 0,
  }));
}

export function isSummaryQuery(query: string): boolean {
  const normalized = foldAccents(query.toLowerCase());
  return SUMMARY_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function getSummaryFallbackChunks(
  chunks: ChunkRecord[],
  maxChunks: number
): ScoredChunk[] {
  return [...chunks]
    .sort((a, b) => {
      if (a.documentId !== b.documentId) {
        return a.documentId.localeCompare(b.documentId);
      }
      return a.chunkIndex - b.chunkIndex;
    })
    .slice(0, maxChunks)
    .map((chunk, index) => ({
      chunk,
      score: Math.max(0.2 - index * 0.01, 0.05),
    }));
}

/** BM25 term-saturation score plus query-term coverage. */
function bm25Score(
  queryTerms: string[],
  tokens: string[],
  idf: Map<string, number>,
  avgDl: number
): { score: number; coverage: number } {
  const dl = tokens.length || 1;
  const tf = new Map<string, number>();
  for (const token of tokens) tf.set(token, (tf.get(token) || 0) + 1);

  let score = 0;
  let present = 0;
  for (const term of queryTerms) {
    const termFreq = tf.get(term) || 0;
    if (termFreq === 0) continue;
    present++;
    const termIdf = idf.get(term) || 0;
    const numerator = termFreq * (BM25_K1 + 1);
    const denominator =
      termFreq + BM25_K1 * (1 - BM25_B + BM25_B * (dl / avgDl));
    score += termIdf * (numerator / denominator);
  }

  return { score, coverage: present / queryTerms.length };
}

/** IDF = log(1 + (N - df + 0.5) / (df + 0.5)), the BM25 idf variant. */
function computeIDF(
  queryTerms: string[],
  tokenizedChunks: string[][]
): Map<string, number> {
  const N = tokenizedChunks.length;
  const idf = new Map<string, number>();

  for (const term of queryTerms) {
    let df = 0;
    for (const tokens of tokenizedChunks) {
      if (tokens.includes(term)) df++;
    }
    idf.set(term, Math.log(1 + (N - df + 0.5) / (df + 0.5)));
  }

  return idf;
}

/**
 * Tokenize into normalized terms: lowercase, accent-folded, stop-words removed,
 * and numerals folded to a canonical form so roman and arabic numbers match.
 */
function tokenize(text: string): string[] {
  return foldAccents(text.toLowerCase())
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .map(foldNumeral)
    .filter((term) => term.length > 1)
    .filter((term) => !STOP_WORDS.has(term));
}

/** Strip diacritics: "presentación" -> "presentacion". */
function foldAccents(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/**
 * Map roman numerals and small integers to one canonical token ("num2") so
 * "avance ii" and "avance 2" score against each other.
 */
function foldNumeral(token: string): string {
  if (/^\d{1,3}$/.test(token)) {
    const n = parseInt(token, 10);
    if (n >= 1 && n <= 99) return `num${n}`;
    return token;
  }
  const roman = ROMAN_TO_ARABIC.get(token);
  if (roman) return `num${roman}`;
  return token;
}

const ROMAN_TO_ARABIC = new Map<string, number>([
  ["ii", 2],
  ["iii", 3],
  ["iv", 4],
  ["vi", 6],
  ["vii", 7],
  ["viii", 8],
  ["ix", 9],
  ["xi", 11],
  ["xii", 12],
  ["xiii", 13],
  ["xiv", 14],
  ["xv", 15],
]);

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for",
  "of", "with", "by", "from", "is", "are", "was", "were", "be", "been",
  "being", "have", "has", "had", "do", "does", "did", "will", "would",
  "could", "should", "may", "might", "shall", "can", "need", "must",
  "it", "its", "this", "that", "these", "those", "i", "me", "my",
  "we", "our", "you", "your", "he", "him", "his", "she", "her",
  "they", "them", "their", "what", "which", "who", "whom", "where",
  "when", "why", "how", "not", "no", "nor", "if", "then", "than",
  "so", "as", "up", "out", "about", "into", "over", "after", "above",
  "below", "between", "under", "just", "also", "very", "too", "only",
  // Spanish stop words (accent-folded to match the tokenizer)
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del",
  "en", "con", "por", "para", "es", "son", "fue", "ser", "esta",
  "como", "mas", "pero", "sus", "le", "ya", "se", "que", "hay",
  "este", "esta", "estos", "estas", "documento", "documentos",
]);

const SUMMARY_PATTERNS = [
  /de que nos habla/,
  /de que trata/,
  /de que va/,
  /resume/,
  /resumen/,
  /resum[eé] el documento/,
  /summari[sz]e/,
  /summary/,
  /overview/,
  /what is this document about/,
  /what does this document talk about/,
];
