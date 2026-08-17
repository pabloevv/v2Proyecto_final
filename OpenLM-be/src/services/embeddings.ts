// Semantic embeddings via the NVIDIA NIM API (OpenAI-compatible /embeddings).
// Used to close the vocabulary gap that pure keyword search cannot — e.g. a
// query for "entregar el avance II" matching a passage that says "presentación
// del avance 2". Chunk vectors are computed once at ingest; the query vector is
// only requested when lexical search is weak, to keep token/credit use low.

const EMBED_BATCH = 32;

export function embeddingsEnabled(): boolean {
  return Boolean(getToken());
}

function getToken(): string {
  return (
    process.env.NVIDIA_API_KEY ||
    process.env.NVIDIA_API_TOKEN ||
    process.env.AI_MODEL_TOKEN ||
    ""
  );
}

function getConfig() {
  return {
    baseUrl:
      process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1",
    model: process.env.NVIDIA_EMBED_MODEL || "nvidia/nv-embedqa-e5-v5",
    token: getToken(),
  };
}

/**
 * Embed a batch of passages (documents to be stored/searched).
 * Returns one vector per input, aligned by index.
 */
export async function embedPassages(texts: string[]): Promise<number[][]> {
  return embed(texts, "passage");
}

/** Embed a single search query. */
export async function embedQuery(text: string): Promise<number[]> {
  const [vector] = await embed([text], "query");
  return vector;
}

async function embed(
  texts: string[],
  inputType: "query" | "passage"
): Promise<number[][]> {
  const { baseUrl, model, token } = getConfig();
  if (!token) throw new Error("NVIDIA_API_KEY is not configured");
  if (texts.length === 0) return [];

  const vectors: number[][] = [];

  for (let i = 0; i < texts.length; i += EMBED_BATCH) {
    const batch = texts.slice(i, i + EMBED_BATCH);
    const response = await fetch(`${baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        input: batch,
        model,
        input_type: inputType,
        encoding_format: "float",
        truncate: "END",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Embedding provider returned ${response.status}: ${errorText}`
      );
    }

    const data = (await response.json()) as {
      data?: Array<{ index: number; embedding: number[] }>;
    };
    const rows = (data.data || [])
      .slice()
      .sort((a, b) => a.index - b.index)
      .map((row) => row.embedding);

    if (rows.length !== batch.length) {
      throw new Error(
        `Embedding count mismatch: expected ${batch.length}, got ${rows.length}`
      );
    }
    vectors.push(...rows);
  }

  return vectors;
}

/** Cosine similarity between two equal-length vectors. */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a || !b || a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
