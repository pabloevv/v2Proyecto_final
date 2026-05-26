export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiResponse {
  content: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

const NVIDIA_BASE_URL =
  process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1";
const NVIDIA_MODEL =
  process.env.NVIDIA_MODEL || "meta/llama-3.1-8b-instruct";
const AI_MODEL_TOKEN = process.env.AI_MODEL_TOKEN || "";

/**
 * Calls the NVIDIA NIM API (OpenAI-compatible) to generate a response.
 */
export async function callAiProvider(
  messages: AiMessage[],
  options?: {
    temperature?: number;
    maxTokens?: number;
  }
): Promise<AiResponse> {
  if (!AI_MODEL_TOKEN) {
    throw new Error("AI_MODEL_TOKEN is not configured");
  }

  const url = `${NVIDIA_BASE_URL}/chat/completions`;

  const body = {
    model: NVIDIA_MODEL,
    messages,
    temperature: options?.temperature ?? 0.3,
    max_tokens: options?.maxTokens ?? 1024,
    top_p: 0.9,
  };

  console.log(`🤖 Calling NVIDIA NIM API (${NVIDIA_MODEL})...`);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${AI_MODEL_TOKEN}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`NVIDIA API error (${response.status}):`, errorText);
    throw new Error(
      `AI provider returned ${response.status}: ${errorText}`
    );
  }

  const data = await response.json();

  const choice = data.choices?.[0];
  if (!choice?.message?.content) {
    throw new Error("AI provider returned empty response");
  }

  return {
    content: choice.message.content.trim(),
    model: data.model || NVIDIA_MODEL,
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        }
      : undefined,
  };
}
