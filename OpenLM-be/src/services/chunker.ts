import { v4 as uuidv4 } from "uuid";
import { ChunkRecord } from "./storage";
import { DocumentExtractionResult } from "./document-extractor";

export interface ChunkInput {
  documentId: string;
  projectId: string;
  extractionResult: DocumentExtractionResult;
}

/**
 * Keeps each extracted section as a single stored chunk.
 * This avoids fragmenting documents into many smaller pieces.
 */
export function chunkDocument(input: ChunkInput): ChunkRecord[] {
  const { documentId, projectId, extractionResult } = input;
  const chunks: ChunkRecord[] = [];
  let globalChunkIndex = 0;

  for (const section of extractionResult.sections) {
    const text = section.text.trim();
    if (!text || text.length === 0) continue;

    chunks.push({
      id: uuidv4(),
      documentId,
      projectId,
      content: text,
      pageNumber: section.pageNumber,
      locationLabel: section.label,
      chunkIndex: globalChunkIndex++,
      tokenEstimate: estimateTokens(text),
    });
  }

  return chunks;
}

function estimateTokens(text: string): number {
  // Rough estimate: ~4 characters per token
  return Math.ceil(text.length / 4);
}
