import { v4 as uuidv4 } from "uuid";
import { ChunkRecord } from "./storage";
import { PdfExtractionResult } from "./pdf-extractor";

const MAX_CHUNK_SIZE = parseInt(process.env.MAX_CHUNK_SIZE || "1200", 10);
const OVERLAP_SIZE = 200; // character overlap between chunks

export interface ChunkInput {
  documentId: string;
  projectId: string;
  extractionResult: PdfExtractionResult;
}

/**
 * Splits extracted PDF text into overlapping chunks.
 * Tries to split on sentence boundaries when possible.
 */
export function chunkDocument(input: ChunkInput): ChunkRecord[] {
  const { documentId, projectId, extractionResult } = input;
  const chunks: ChunkRecord[] = [];
  let globalChunkIndex = 0;

  for (const page of extractionResult.pages) {
    const text = page.text.trim();
    if (!text || text.length === 0) continue;

    const pageChunks = splitTextIntoChunks(text, MAX_CHUNK_SIZE, OVERLAP_SIZE);

    for (const chunkText of pageChunks) {
      chunks.push({
        id: uuidv4(),
        documentId,
        projectId,
        content: chunkText,
        pageNumber: page.pageNumber,
        chunkIndex: globalChunkIndex++,
        tokenEstimate: estimateTokens(chunkText),
      });
    }
  }

  return chunks;
}

function splitTextIntoChunks(
  text: string,
  maxSize: number,
  overlap: number
): string[] {
  if (text.length <= maxSize) {
    return [text];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + maxSize, text.length);

    // Try to break at a sentence boundary
    if (end < text.length) {
      const segment = text.slice(start, end);
      const lastSentenceEnd = findLastSentenceBoundary(segment);
      if (lastSentenceEnd > maxSize * 0.3) {
        end = start + lastSentenceEnd;
      }
    }

    const chunk = text.slice(start, end).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    // Move start forward, accounting for overlap
    start = end - overlap;
    if (start <= (chunks.length > 1 ? end - maxSize + overlap : 0)) {
      start = end; // Prevent infinite loop
    }
  }

  return chunks;
}

function findLastSentenceBoundary(text: string): number {
  // Look for sentence-ending punctuation followed by space
  const sentenceEnders = [". ", "! ", "? ", ".\n", "!\n", "?\n"];
  let lastPos = -1;

  for (const ender of sentenceEnders) {
    const pos = text.lastIndexOf(ender);
    if (pos > lastPos) {
      lastPos = pos + ender.length;
    }
  }

  return lastPos;
}

function estimateTokens(text: string): number {
  // Rough estimate: ~4 characters per token
  return Math.ceil(text.length / 4);
}
