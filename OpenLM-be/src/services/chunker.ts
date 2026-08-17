import { v4 as uuidv4 } from "uuid";
import { ChunkRecord } from "./storage";
import { DocumentExtractionResult } from "./document-extractor";

export interface ChunkInput {
  documentId: string;
  projectId: string;
  extractionResult: DocumentExtractionResult;
}

// Passage-level chunking keeps each stored chunk small and focused so keyword
// and semantic scoring is not diluted by page-sized blobs. A large PDF page can
// mix a week number, several bullets and unrelated notes; splitting into
// overlapping passages lets retrieval isolate the sentence that actually
// answers the question (and gives precise citations).
const TARGET_CHARS = parseInt(process.env.CHUNK_TARGET_CHARS || "600", 10);
const OVERLAP_CHARS = parseInt(process.env.CHUNK_OVERLAP_CHARS || "120", 10);
const MAX_CHARS = parseInt(process.env.CHUNK_MAX_CHARS || "900", 10);

/**
 * Splits each extracted section into overlapping passages. Sections short
 * enough already are kept whole; longer ones are sliced on sentence/bullet
 * boundaries with a sliding overlap so no fact is stranded across a cut.
 */
export function chunkDocument(input: ChunkInput): ChunkRecord[] {
  const { documentId, projectId, extractionResult } = input;
  const chunks: ChunkRecord[] = [];
  let globalChunkIndex = 0;

  for (const section of extractionResult.sections) {
    const text = section.text.trim();
    if (!text) continue;

    const passages =
      text.length <= MAX_CHARS ? [text] : splitIntoPassages(text);

    for (const passage of passages) {
      const content = passage.trim();
      if (!content) continue;

      chunks.push({
        id: uuidv4(),
        documentId,
        projectId,
        content,
        pageNumber: section.pageNumber,
        locationLabel: section.label,
        chunkIndex: globalChunkIndex++,
        tokenEstimate: estimateTokens(content),
      });
    }
  }

  return chunks;
}

/**
 * Sentence-aware sliding window. Accumulates sentences up to ~TARGET_CHARS,
 * then starts the next passage carrying an overlap tail so context spanning a
 * boundary survives in both neighbours.
 */
function splitIntoPassages(text: string): string[] {
  const sentences = splitSentences(text);
  const passages: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    const piece = sentence.trim();
    if (!piece) continue;

    // A single very long sentence still needs hard slicing.
    if (piece.length > MAX_CHARS) {
      if (current) {
        passages.push(current);
        current = "";
      }
      for (const slice of hardSlice(piece)) passages.push(slice);
      continue;
    }

    if (current.length + piece.length + 1 > TARGET_CHARS && current) {
      passages.push(current);
      current = tail(current, OVERLAP_CHARS);
    }
    current = current ? `${current} ${piece}` : piece;
  }

  if (current.trim()) passages.push(current.trim());
  return passages;
}

/** Split on sentence terminators and bullet markers, keeping the delimiters. */
function splitSentences(text: string): string[] {
  return text
    .replace(/\s*[•·▪]\s*/g, " \n• ")
    .split(/(?<=[.!?:;])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Return the last `n` chars of `text`, snapped to a word boundary. */
function tail(text: string, n: number): string {
  if (text.length <= n) return text;
  const slice = text.slice(text.length - n);
  const space = slice.indexOf(" ");
  return space > 0 ? slice.slice(space + 1) : slice;
}

/** Hard-slice an oversized run of text with overlap, on word boundaries. */
function hardSlice(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + TARGET_CHARS, text.length);
    if (end < text.length) {
      const space = text.lastIndexOf(" ", end);
      if (space > start) end = space;
    }
    out.push(text.slice(start, end).trim());
    if (end >= text.length) break;
    start = Math.max(end - OVERLAP_CHARS, start + 1);
  }
  return out;
}

function estimateTokens(text: string): number {
  // Rough estimate: ~4 characters per token
  return Math.ceil(text.length / 4);
}
