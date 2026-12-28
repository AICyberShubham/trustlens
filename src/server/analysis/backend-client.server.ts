/**
 * Client for the external Python detection backend.
 *
 * The backend is a plain FastAPI service (`backend/` in this repo, deployed
 * separately). It owns all the real model inference — OpenCV, MediaPipe,
 * InsightFace, Whisper, HF classifiers. This module just forwards the
 * uploaded bytes and normalises the response into our domain shape.
 */

import type { AnalysisReport, CheckResult, MediaType, VerdictLevel } from "@/domain/analysis";
import { getServerConfig } from "../config/index.server";
import { AppError } from "../errors";
import { logger } from "../logger.server";

interface BackendCheck {
  id: string;
  name: string;
  category: string;
  weight: number;
  score: number;
  status: "pass" | "warn" | "fail" | "skipped";
  evidence: string;
  confidence: number;
}

interface BackendReport {
  id: string;
  file_name: string;
  file_type: MediaType;
  file_size: number;
  duration_seconds: number | null;
  timestamp: string;
  trust_score: number;
  confidence: number;
  verdict: VerdictLevel;
  verdict_label: string;
  summary: string;
  explanation: string;
  checks: BackendCheck[];
  recommendations: string[];
  engine: string;
  processing_ms: number;
}

const ENDPOINT_BY_TYPE: Record<MediaType, string> = {
  image: "/analyze/image",
  video: "/analyze/video",
  audio: "/analyze/audio",
};

export function isBackendConfigured(): boolean {
  return getServerConfig().detectionBackendUrl !== null;
}

function normalize(raw: BackendReport): AnalysisReport {
  const checks: CheckResult[] = raw.checks
    .filter((c) => c.status !== "skipped")
    .map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      weight: c.weight,
      score: c.score,
      status: c.status === "skipped" ? "warn" : c.status,
      evidence: c.evidence,
    }));

  return {
    id: raw.id,
    fileName: raw.file_name,
    fileType: raw.file_type,
    fileSize: raw.file_size,
    timestamp: raw.timestamp,
    trustScore: raw.trust_score,
    confidence: raw.confidence,
    verdict: raw.verdict,
    verdictLabel: raw.verdict_label,
    summary: raw.summary,
    explanation: raw.explanation,
    checks,
    recommendations: raw.recommendations,
    engine: raw.engine,
  };
}

export async function runBackendAnalysis(input: {
  fileName: string;
  fileType: MediaType;
  mimeType: string;
  dataBase64: string;
}): Promise<AnalysisReport> {
  const cfg = getServerConfig();
  if (!cfg.detectionBackendUrl) {
    throw new AppError("Detection backend URL not configured", {
      userMessage: "The detection backend is not configured.",
      statusCode: 500,
      code: "backend_not_configured",
    });
  }

  // Decode base64 → Blob for multipart upload.
  const bin = Uint8Array.from(atob(input.dataBase64), (c) => c.charCodeAt(0));
  const blob = new Blob([bin], { type: input.mimeType || "application/octet-stream" });

  const form = new FormData();
  form.append("file", blob, input.fileName || "upload");

  const url = cfg.detectionBackendUrl.replace(/\/+$/, "") + ENDPOINT_BY_TYPE[input.fileType];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), cfg.detectionBackendTimeoutMs);

  const traceId = logger.newTraceId();
  logger.info("backend_request", { traceId, url, bytes: bin.length, fileType: input.fileType });

  try {
    const res = await fetch(url, {
      method: "POST",
      body: form,
      signal: controller.signal,
      headers: cfg.detectionBackendApiKey
        ? { "x-api-key": cfg.detectionBackendApiKey }
        : undefined,
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      logger.error("backend_error", { traceId, status: res.status, body: bodyText.slice(0, 500) });
      throw new AppError(`Backend returned ${res.status}`, {
        userMessage:
          res.status === 413
            ? "The uploaded file is too large for the detection service."
            : "The detection service failed to analyze this file. Please try again.",
        statusCode: 502,
        code: "backend_error",
      });
    }

    const json = (await res.json()) as BackendReport;
    logger.info("backend_ok", { traceId, reportId: json.id, trust: json.trust_score });
    return normalize(json);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if ((err as Error).name === "AbortError") {
      throw new AppError("Backend timeout", {
        userMessage: "Analysis is taking longer than expected. Please try a smaller file.",
        statusCode: 504,
        code: "backend_timeout",
      });
    }
    logger.error("backend_fetch_failed", { traceId, err: String(err) });
    throw new AppError("Backend unreachable", {
      userMessage: "Could not reach the detection service. Please try again shortly.",
      statusCode: 502,
      code: "backend_unreachable",
    });
  } finally {
    clearTimeout(timeout);
  }
}
