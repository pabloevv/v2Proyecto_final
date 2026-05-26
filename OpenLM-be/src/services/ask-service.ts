import { getChunksByProject, getDocumentById } from "./storage";
import { retrieveRelevantChunks, ScoredChunk } from "./retriever";
import { callAiProvider, AiMessage } from "./ai-provider";

const MIN_RELEVANCE_SCORE = parseFloat(
  process.env.MIN_RELEVANCE_SCORE || "0.35"
);
const MAX_CONTEXT_CHUNKS = parseInt(
  process.env.MAX_CONTEXT_CHUNKS || "8",
  10
);

export interface AskResult {
  status: "answered" | "blocked" | "error";
  answer: string;
  sources: SourceReference[];
}

export interface SourceReference {
  documentId: string;
  documentName: string;
  pageNumber: number;
  chunkId: string;
  score: number;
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

  // 2. Retrieve relevant chunks
  const scoredChunks = retrieveRelevantChunks(
    question,
    allChunks,
    MAX_CONTEXT_CHUNKS,
    MIN_RELEVANCE_SCORE
  );

  // 3. Relevance gate
  if (scoredChunks.length === 0) {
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
    `📚 Found ${scoredChunks.length} relevant chunks (top score: ${scoredChunks[0].score.toFixed(4)})`
  );

  // 4. Build sources
  const sources = await buildSources(scoredChunks);

  // 5. Build context and prompt
  const context = buildContext(scoredChunks);
  const messages = buildMessages(question, context);

  // 6. Call AI
  try {
    const aiResponse = await callAiProvider(messages);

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
      chunkId: chunk.id,
      score: Math.round(score * 10000) / 10000,
    });
  }

  return sources;
}

function buildContext(scoredChunks: ScoredChunk[]): string {
  return scoredChunks
    .map(
      ({ chunk }, i) =>
        `[Source ${i + 1} - Page ${chunk.pageNumber}]\n${chunk.content}`
    )
    .join("\n\n---\n\n");
}

function buildMessages(question: string, context: string): AiMessage[] {
  const systemPrompt = `You are a helpful document assistant. You answer questions ONLY based on the provided document context. 

RULES:
1. Only use information from the provided context to answer questions
2. If the context doesn't contain enough information to fully answer the question, say so clearly
3. Reference which source(s) you used when answering
4. Be concise but thorough
5. Do NOT make up information that is not in the context
6. Answer in the same language as the question`;

  const userPrompt = `Context from uploaded documents:

${context}

---

Question: ${question}`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
}
