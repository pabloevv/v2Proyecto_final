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

interface ProviderPayload {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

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
  const nvidiaBaseUrl =
    process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1";
  const nvidiaModel =
    process.env.NVIDIA_MODEL || "meta/llama-3.1-8b-instruct";
  const aiModelToken =
    process.env.NVIDIA_API_KEY ||
    process.env.NVIDIA_API_TOKEN ||
    process.env.AI_MODEL_TOKEN ||
    "";

  if (!aiModelToken) {
    throw new Error("NVIDIA_API_KEY is not configured");
  }

  const url = `${nvidiaBaseUrl}/chat/completions`;

  const body = {
    model: nvidiaModel,
    messages,
    temperature: options?.temperature ?? 0.4,
    max_tokens: options?.maxTokens ?? 1024,
    top_p: 0.95,
    stream: false,
    chat_template_kwargs: {
      enable_thinking: false,
    },
  };

  console.log(`🤖 Calling NVIDIA NIM API (${nvidiaModel})...`);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${aiModelToken}`,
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

  const data = (await response.json()) as ProviderPayload;

  const choice = data.choices?.[0];
  if (!choice?.message?.content) {
    throw new Error("AI provider returned empty response");
  }

  return {
    content: choice.message.content.trim(),
    model: data.model || nvidiaModel,
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens ?? 0,
          completionTokens: data.usage.completion_tokens ?? 0,
          totalTokens: data.usage.total_tokens ?? 0,
        }
      : undefined,
  };
}
