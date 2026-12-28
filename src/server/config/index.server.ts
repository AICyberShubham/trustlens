/**
 * Server-side config. Read once, log once, reuse.
 *
 * Everything that touches `process.env` lives here. Callers get a typed
 * object back — if a required env var is missing we throw immediately so
 * the failure surfaces at the top of the stack instead of inside a fetch.
 *
 * Note: this module is server-only (filename ends in `.server`) so bundling
 * it into the client bundle is blocked by the Vite config.
 */

import { AppError } from "../errors";

export interface ServerConfig {
  apiKey: string;
  analysisModel: string;
  gatewayBaseUrl: string;
  analysisTimeoutMs: number;
  /** External Python detection backend. When set, the primary analysis path. */
  detectionBackendUrl: string | null;
  detectionBackendApiKey: string | null;
  detectionBackendTimeoutMs: number;
}

let cached: ServerConfig | null = null;

export function getServerConfig(): ServerConfig {
  if (cached) return cached;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AppError("GEMINI_API_KEY is not configured on the server.", {
      userMessage: "The analysis service is not configured. Please contact support.",
      statusCode: 500,
      code: "missing_api_key",
    });
  }

  cached = {
    apiKey,
    analysisModel: process.env.TRUTHLENS_ANALYSIS_MODEL ?? "gemini-3.8-flash",
    gatewayBaseUrl: process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta/openai",
    analysisTimeoutMs: Number(process.env.TRUTHLENS_ANALYSIS_TIMEOUT_MS ?? 45_000),
    detectionBackendUrl: (process.env.DETECTION_BACKEND_URL ?? "").trim() || null,
    detectionBackendApiKey: (process.env.DETECTION_BACKEND_API_KEY ?? "").trim() || null,
    detectionBackendTimeoutMs: Number(process.env.DETECTION_BACKEND_TIMEOUT_MS ?? 120_000),
  };

  return cached;
}
