> Language / Idioma: [English](AI_AND_RULES.md) | [Espanol](IA_Y_REGLAS.md) | [Main README](../README.en.md)

# OpenLM - AI and Backend Rules

This document explains how OpenLM's AI flow works and which backend rules make the system answer only from uploaded documents.

## Main Idea

OpenLM is not a general-purpose chatbot. It works as a document-grounded assistant.

The main rule is:

> If there is not enough evidence in the notebook documents, the system should not answer from general knowledge.

For that reason, the backend first tries to find relevant passages inside the uploaded documents. It calls the AI provider only when it finds evidence.

## General Question Flow

When the user asks a question, the backend follows this flow:

```text
User question
      |
      v
Load project chunks
      |
      v
Find relevant chunks with local TF-IDF
      |
      v
Apply relevance gate
      |
      +-- No evidence --> status: "blocked"
      |
      +-- Evidence found --> build context
                              |
                              v
                        call NVIDIA NIM
                              |
                              v
                    return answer + sources
```

The main logic is located in:

- `src/services/ask-service.ts`
- `src/services/retriever.ts`
- `src/services/ai-provider.ts`

## Information Retrieval

OpenLM uses local keyword-based retrieval, similar to TF-IDF. It does not use embeddings or a vector database.

The responsible file is `src/services/retriever.ts`.

The retrieval flow does the following:

1. Normalizes the question.
2. Splits the text into terms.
3. Removes common English and Spanish words.
4. Calculates each term's importance across chunks.
5. Scores each chunk.
6. Sorts chunks by relevance.
7. Returns only the best chunks.

The score increases when:

- the chunk contains several question terms;
- an exact phrase appears;
- there is good term coverage;
- the normalized question appears directly inside the text.

## Relevance Gate

The relevance gate is the most important rule in the system.

Related variable:

```env
MIN_RELEVANCE_SCORE=0.35
```

If no chunk passes the threshold, the backend returns:

```json
{
  "status": "blocked",
  "answer": "I could not find enough relevant information in the uploaded documents to answer your question. Please try rephrasing your question or upload more relevant documents.",
  "sources": []
}
```

In that case, the AI model is not called.

This protects against:

- fabricated answers;
- use of general knowledge;
- questions outside the notebook content;
- simple prompt injection attempts;
- answers without evidence.

## Summary Fallback

There is a controlled exception for summary questions.

If the question appears to request a summary, for example:

- "summarize the document";
- "what is this about";
- "overview";
- "summary";
- "de que trata";

then the backend can use the first notebook chunks even if normal retrieval did not find strong lexical matches.

This allows the system to answer broad questions about a document without blocking too aggressively.

The logic is:

```ts
isSummaryQuery(question)
getSummaryFallbackChunks(...)
```

## Context Construction

When relevant chunks exist, the backend builds context like this:

```text
[Source 1 - Page 2]
Text from the selected chunk...

---

[Source 2 - Page 5]
Another relevant passage...
```

That context is the only document content sent to the model along with the user's question.

The model does not receive all complete documents. It only receives the passages selected by the backend.

## Prompt Rules

The system prompt is in `src/services/ask-service.ts`.

The current rules are:

```text
You are a helpful document assistant. You answer questions ONLY based on the provided document context.

RULES:
1. Only use information from the provided context to answer questions
2. If the context doesn't contain enough information to fully answer the question, say so clearly
3. Reference which source(s) you used when answering
4. Be concise but thorough
5. Do NOT make up information that is not in the context
6. Answer in the same language as the question
```

These rules are a second security layer. The first layer is still the relevance gate.

## AI Provider

The provider code is in `src/services/ai-provider.ts`.

OpenLM calls NVIDIA NIM through an OpenAI-compatible endpoint:

```text
POST /chat/completions
```

Main variables:

```env
NVIDIA_API_KEY=...
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=meta/llama-3.1-8b-instruct
```

Default parameters:

```ts
temperature: 0.4
max_tokens: 1024
top_p: 0.95
stream: false
enable_thinking: false
```

The low temperature helps keep answers stable and less creative.

## Sources and Citations

Each answer includes a list of sources.

Each source contains:

- `documentId`
- `documentName`
- `pageNumber`
- `locationLabel`
- `chunkId`
- `score`
- `content`

The `content` field matters because it stores the exact passage that was given to the AI. The frontend uses it to show the cited passage without making another model call.

## Possible States

The endpoint `POST /api/projects/:projectId/ask` can return three states:

```ts
status: "answered" | "blocked" | "error"
```

### answered

Evidence was found, the model was called, and an answer was generated.

### blocked

There were no documents, or not enough evidence was found. This is not necessarily an error; it is expected behavior to avoid fabricated answers.

### error

There was a problem calling the AI provider or processing the question.

## Rules Required To Preserve Current Behavior

To keep OpenLM working as a document-grounded assistant:

1. Do not call the model before retrieval and the relevance gate.
2. Do not send complete documents when only relevant chunks are needed.
3. Keep sources in the response.
4. Keep the prompt limited to answering from context.
5. Do not lower `MIN_RELEVANCE_SCORE` too much, because that increases off-topic answers.
6. Do not remove the `blocked` state, because it is central to the design.
7. Do not rely only on the prompt; the real protection happens before calling the AI.

## Key Files

| File | Purpose |
|---|---|
| `src/routes/ask.ts` | Receives questions and validates input. |
| `src/services/ask-service.ts` | Orchestrates retrieval, rules, prompt, and response. |
| `src/services/retriever.ts` | Finds relevant chunks with local scoring. |
| `src/services/ai-provider.ts` | Calls NVIDIA NIM. |
| `src/services/chunker.ts` | Converts extracted sections into chunks. |
| `src/services/document-extractor.ts` | Extracts text from PDFs, DOCX, Excel files, images, and URLs. |

## Technical Definitions

Format used: `Term. (n.d.). Definition within OpenLM.`

**Chunk. (n.d.).** A text fragment extracted from a document and stored as an independent search unit. In OpenLM, a chunk includes text, page or section, document ID, order inside the document, and an estimated token count. The AI does not receive the complete document; it receives the chunks the backend considers relevant.

**Chunking. (n.d.).** The process of converting extracted document text into chunks. In this project, `src/services/chunker.ts` keeps each extracted section as one chunk. For example, a PDF page or an Excel sheet can become a chunk.

**Context. (n.d.).** The set of selected chunks sent to the model together with the user's question. Context limits where the answer can come from. If something is not in the context, the model should say there is not enough information.

**Source. (n.d.).** A reference that indicates which document, page, or section produced a chunk used for the answer. In the backend response, sources appear inside the `sources` array.

**Grounded answer. (n.d.).** An answer based on concrete evidence from the documents. In OpenLM, an answer is considered grounded when it was generated from retrieved notebook chunks and returned with sources.

**Relevance gate. (n.d.).** The rule that decides whether there is enough evidence before calling the model. If there are no chunks with an acceptable score, the backend returns `status: "blocked"` and does not call the AI provider.

**Score. (n.d.).** A numeric value representing how relevant a chunk appears to be for the question. The higher the score, the more likely the chunk is to be used as context.

**Threshold. (n.d.).** The minimum value required to accept a chunk as evidence. In OpenLM, this is configured with `MIN_RELEVANCE_SCORE`. If the score is below the threshold, the chunk can be discarded.

**TF-IDF. (n.d.).** A keyword retrieval method. It measures term importance by considering how often a term appears in a chunk and how common or rare it is across the chunk set. OpenLM uses a simple version of this idea in `src/services/retriever.ts`.

**Term frequency. (n.d.).** The number of times a word appears inside a chunk. In general, if a word from the question appears several times in a chunk, that chunk can gain relevance.

**Inverse document frequency. (n.d.).** A value that gives more weight to uncommon words and less weight to words that appear in many chunks. It helps prevent overly general terms from dominating retrieval.

**Stop words. (n.d.).** Common words removed because they add little value for evidence search. Examples: "the", "and", "de", "que", "para". OpenLM includes English and Spanish stop words.

**Retriever. (n.d.).** The component that searches and ranks relevant chunks for a question. In OpenLM, it is implemented in `src/services/retriever.ts`.

**Summary fallback. (n.d.).** A controlled exception for broad questions like "summarize the document" or "what is this about". If the question looks like a summary request, the backend can use the first notebook chunks even when normal retrieval does not find strong matches.

**Prompt. (n.d.).** An instruction sent to the model. In OpenLM, the prompt includes strict rules for answering only from context and citing sources.

**System prompt. (n.d.).** The higher-priority message that defines the expected model behavior. In this project, it tells the model to answer only from context, avoid fabrication, and use the same language as the question.

**User prompt. (n.d.).** The message that contains the retrieved context and the user's question. It is the query-specific content for each request.

**Token. (n.d.).** An approximate unit of text processed by the model. It can be a word, part of a word, or punctuation. OpenLM estimates tokens in `src/services/chunker.ts` with a simple rule: around 4 characters per token.

**Temperature. (n.d.).** A parameter that controls variation or creativity in the model response. OpenLM uses `temperature: 0.4`, a low value for more stable answers.

**Top_p. (n.d.).** A sampling parameter that limits the set of possible words the model can choose from. OpenLM uses `top_p: 0.95`.

**OCR. (n.d.).** Optical character recognition. It extracts text from images. OpenLM does this with `tesseract.js`, and the language is configured with `OCR_LANG`.

**MIME type. (n.d.).** A technical type that describes a file format, for example `application/pdf` or `image/png`. OpenLM uses it together with the extension to validate uploaded files.

**Endpoint. (n.d.).** An HTTP route exposed by the backend. For example, `POST /api/projects/:projectId/ask` is the endpoint for questions.

**Payload. (n.d.).** Data sent in an HTTP request or response. For example, the question payload is `{ "question": "..." }`.

**NVIDIA NIM. (n.d.).** The external service used by OpenLM to generate answers. The backend sends messages to it using an OpenAI Chat Completions-compatible format.

**OpenAI-compatible. (n.d.).** A way to say that an endpoint accepts a structure similar to the OpenAI API, especially `messages`, `model`, `temperature`, and `max_tokens`.

**Embedding. (n.d.).** A numeric representation of text commonly used for semantic search. OpenLM currently does not use embeddings; it uses local keyword-based retrieval.

**Vector database. (n.d.).** A database specialized in searching embeddings by similarity. OpenLM currently does not use a vector database; it stores data in `storage/db.json`.

## Short Summary

OpenLM's AI does not decide which documents to use. The backend first selects evidence locally. Then the AI only drafts an answer using that context. This separation is what lets OpenLM answer with sources and block questions without evidence.
