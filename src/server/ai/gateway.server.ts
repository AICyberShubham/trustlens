// Small fetch wrapper for Gemini's OpenAI-compatible chat endpoint.

import { getServerConfig } from "../config/index.server";
import { GatewayError, QuotaExhaustedError, RateLimitError } from "../errors";
import { logger } from "../logger.server";

export type ChatContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "input_audio"; input_audio: { data: string; format: string } };

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | ChatContentPart[];
}

export interface ChatCompletionRequest {
  model?: string;
  messages: ChatMessage[];
  responseFormat?: "json_object" | "text";
  /** Optional AbortSignal — service layer owns timeouts. */
  signal?: AbortSignal;
}

interface RawChatResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

async function readErrorText(response: Response): Promise<string> {
  try {
    return (await response.text()).slice(0, 500);
  } catch {
    return "";
  }
}

/** Returns the raw assistant `content` string from a chat completion. */
export async function postChatCompletion(request: ChatCompletionRequest): Promise<string> {
  const config = getServerConfig();
  const traceId = logger.newTraceId();

  const response = await fetch(`${config.gatewayBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: request.model ?? config.analysisModel,
      messages: request.messages,
      ...(request.responseFormat === "json_object"
        ? { response_format: { type: "json_object" } }
        : {}),
    }),
    signal: request.signal,
  });

  if (!response.ok) {
    const detail = await readErrorText(response);
    logger.warn("ai_gateway_chat_failed", { traceId, status: response.status, detail });
    if (response.status === 429) throw new RateLimitError();
    if (response.status === 402) throw new QuotaExhaustedError();
    throw new GatewayError(`Chat completion failed: ${response.status}`, response.status);
  }

  const body = (await response.json()) as RawChatResponse;
  const content = body.choices?.[0]?.message?.content;
  if (!content) {
    logger.warn("ai_gateway_chat_empty_content", { traceId });
    throw new GatewayError("Chat completion returned no content.");
  }
  return content;
}
