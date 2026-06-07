import { ChunkRecord } from "./storage";

export interface ScoredChunk {
  chunk: ChunkRecord;
  score: number;
}

/**
 * TF-IDF-inspired keyword-based retrieval.
 * Scores each chunk against the query using term frequency and
 * inverse document frequency approximations.
 */
export function retrieveRelevantChunks(
  query: string,
  chunks: ChunkRecord[],
  maxChunks: number,
  minScore: number
): ScoredChunk[] {
  if (chunks.length === 0) return [];

  const queryTerms = tokenize(query);
  if (queryTerms.length === 0) return [];
  const normalizedQuery = normalizeText(query);

  // Compute IDF for each query term across all chunks
  const idf = computeIDF(queryTerms, chunks);

  // Score each chunk
  const scored: ScoredChunk[] = chunks.map((chunk) => {
    const score = computeTFIDFScore(
      queryTerms,
      chunk.content,
      idf,
      normalizedQuery
    );
    return { chunk, score };
  });

  // Filter by minimum score and sort descending
  const sorted = scored.sort((a, b) => b.score - a.score);
  const filtered = sorted
    .filter((s) => s.score >= minScore)
    .slice(0, maxChunks);

  if (filtered.length > 0) {
    return filtered;
  }

  // Fallback: if lexical matching found something but scores stayed low,
  // keep the strongest positive matches instead of hard-blocking.
  const positiveMatches = sorted
    .filter((s) => s.score > 0)
    .slice(0, Math.min(maxChunks, 4));

  if (positiveMatches.length > 0) {
    return positiveMatches;
  }

  return filtered;
}

export function isSummaryQuery(query: string): boolean {
  const normalized = normalizeText(query);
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

/**
 * Tokenize text into normalized terms.
 */
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\sáéíóúñüà-ÿ]/g, " ")
    .split(/\s+/)
    .filter((term) => term.length > 1)
    .filter((term) => !STOP_WORDS.has(term));
}

/**
 * Compute IDF for each query term.
 * IDF = log(N / (1 + df)) where df = number of chunks containing the term.
 */
function computeIDF(
  queryTerms: string[],
  chunks: ChunkRecord[]
): Map<string, number> {
  const N = chunks.length;
  const idf = new Map<string, number>();

  for (const term of queryTerms) {
    let df = 0;
    for (const chunk of chunks) {
      if (chunk.content.toLowerCase().includes(term)) {
        df++;
      }
    }
    idf.set(term, Math.log((N + 1) / (1 + df)) + 1);
  }

  return idf;
}

/**
 * Compute a TF-IDF score for a document against query terms.
 * Normalized by query length to keep scores in a reasonable range.
 */
function computeTFIDFScore(
  queryTerms: string[],
  content: string,
  idf: Map<string, number>,
  normalizedQuery: string
): number {
  const contentLower = normalizeText(content);
  const contentTokens = tokenize(content);
  const contentLength = contentTokens.length || 1;

  let score = 0;

  for (const term of queryTerms) {
    // Term frequency (normalized by document length)
    let tf = 0;
    for (const token of contentTokens) {
      if (token === term) tf++;
    }
    const normalizedTF = tf / contentLength;

    // TF-IDF
    const termIDF = idf.get(term) || 0;
    score += normalizedTF * termIDF;
  }

  // Normalize by number of query terms
  score = score / queryTerms.length;

  // Boost for exact phrase matches
  const queryPhrase = queryTerms.join(" ");
  if (contentLower.includes(queryPhrase)) {
    score *= 2;
  }

  // Boost for having many query terms present
  const termsPresent = queryTerms.filter((t) =>
    contentLower.includes(t)
  ).length;
  const coverage = termsPresent / queryTerms.length;
  score *= 0.5 + coverage * 0.5;

  // Strong boost for direct substring matches on the raw normalized query.
  if (normalizedQuery.length > 2 && contentLower.includes(normalizedQuery)) {
    score += 0.35;
  } else if (coverage > 0) {
    score += coverage * 0.08;
  }

  return score;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\sáéíóúñüà-ÿ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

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
  // Spanish stop words
  "el", "la", "los", "las", "un", "una", "unos", "unas", "de", "del",
  "en", "con", "por", "para", "es", "son", "fue", "ser", "está",
  "como", "más", "pero", "sus", "le", "ya", "se", "que", "qué",
  "este", "esta", "estos", "estas", "documento", "documentos",
]);

const SUMMARY_PATTERNS = [
  /de que nos habla/,
  /de qué nos habla/,
  /de que trata/,
  /de qué trata/,
  /de que va/,
  /de qué va/,
  /resume/,
  /resumen/,
  /resum[eé] el documento/,
  /summari[sz]e/,
  /summary/,
  /overview/,
  /what is this document about/,
  /what does this document talk about/,
];
