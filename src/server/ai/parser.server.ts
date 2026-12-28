/**
 * Tolerant JSON parser for model output.
 *
 * Gemini almost always returns valid JSON when we ask for
 * `response_format: json_object`, but "almost always" isn't good enough for
 * a UI that needs to render a report. This helper:
 *
 *   1. strips optional ```json fences,
 *   2. tries a direct JSON.parse,
 *   3. falls back to extracting the widest {...} slice.
 *
 * If all three fail we throw — the service layer decides how to surface it.
 */

import { GatewayError } from "../errors";

export interface RawModelCheck {
  id: string;
  score: number;
  evidence?: string;
}

export interface RawModelResponse {
  checks?: RawModelCheck[];
  confidence?: number;
  explanation?: string;
  summary?: string;
  recommendations?: string[];
}

const FENCE_PATTERN = /^```(?:json)?\s*|\s*```$/gi;

export function parseModelJson(raw: string): RawModelResponse {
  const cleaned = raw.trim().replace(FENCE_PATTERN, "").trim();

  try {
    return JSON.parse(cleaned) as RawModelResponse;
  } catch {
    // Fall through to slice extraction.
  }

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as RawModelResponse;
    } catch {
      // Fall through to error.
    }
  }

  throw new GatewayError("Analysis engine returned unparseable JSON.");
}
