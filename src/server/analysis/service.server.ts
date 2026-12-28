/**
 * The analysis service.
 *
 * A server function's job is transport + validation. The real work — building
 * the prompt, calling the gateway, parsing, weighting the scores, packaging
 * the report — lives here so we can:
 *
 *   - unit-test it without spinning up a request,
 *   - swap the gateway for a fake in tests,
 *   - reason about the pipeline in one place.
 *
 * Anything user-facing that goes wrong throws an AppError subclass; the
 * server function catches those and forwards the message.
 */

import {
  computeTrustScore,
  getChecksFor,
  statusFromScore,
  verdictFromScore,
  VERDICT_LABELS,
  type AnalysisReport,
  type CheckResult,
  type MediaType,
} from "@/domain/analysis";

import { getServerConfig } from "../config/index.server";
import { AppError } from "../errors";
import { logger } from "../logger.server";
import {
  postChatCompletion,
  type ChatContentPart,
} from "../ai/gateway.server";
import { buildAnalysisPrompt } from "../ai/prompts.server";
import { parseModelJson } from "../ai/parser.server";

export interface AnalyzeMediaInput {
  fileName: string;
  fileType: MediaType;
  fileSize: number;
  mimeType: string;
  /** Base64 payload — no `data:` prefix. */
  dataBase64: string;
}

/**
 * Build the multimodal content block for the model. We accept video frames
 * as pre-extracted images (the client hands us a JPEG), so `video` reuses
 * the image path here.
 */
function buildMediaContent(input: AnalyzeMediaInput): ChatContentPart {
  if (input.fileType === "audio") {
    return {
      type: "input_audio",
      input_audio: {
        data: input.dataBase64,
        format: detectAudioFormat(input.mimeType),
      },
    };
  }
  const mime = input.mimeType || (input.fileType === "video" ? "image/jpeg" : "image/png");
  return {
    type: "image_url",
    image_url: { url: `data:${mime};base64,${input.dataBase64}` },
  };
}

// Gemini accepts a small set of format strings; map anything close enough.
function detectAudioFormat(mimeType: string): string {
  if (/webm/i.test(mimeType)) return "webm";
  if (/(mp3|mpeg)/i.test(mimeType)) return "mp3";
  if (/wav/i.test(mimeType)) return "wav";
  if (/(m4a|mp4)/i.test(mimeType)) return "m4a";
  if (/ogg/i.test(mimeType)) return "ogg";
  return "wav";
}

/**
 * Normalize the raw model output into a fully-formed report.
 *
 * If the model skips a check we insert a neutral fallback (score 60,
 * evidence flagging that we made it up). Better a middle-of-the-road
 * placeholder than crashing the UI.
 */
function assembleReport(
  input: AnalyzeMediaInput,
  raw: ReturnType<typeof parseModelJson>,
  engine: string,
): AnalysisReport {
  const specs = getChecksFor(input.fileType);
  const scoredById = new Map((raw.checks ?? []).map((c) => [c.id, c]));

  const checks: CheckResult[] = specs.map((spec) => {
    const rawCheck = scoredById.get(spec.id);
    const clamped = clampScore(rawCheck?.score);
    const evidence = (rawCheck?.evidence ?? "Insufficient signal — neutral score assigned.")
      .toString()
      .slice(0, 220);
    return {
      id: spec.id,
      name: spec.name,
      category: spec.category,
      weight: spec.weight,
      score: clamped,
      status: statusFromScore(clamped),
      evidence,
    };
  });

  const trustScore = computeTrustScore(checks);
  const verdict = verdictFromScore(trustScore);
  const confidence = clampScore(raw.confidence, 70);

  return {
    id: makeReportId(),
    fileName: input.fileName,
    fileType: input.fileType,
    fileSize: input.fileSize,
    timestamp: new Date().toISOString(),
    trustScore,
    confidence,
    verdict,
    verdictLabel: VERDICT_LABELS[verdict],
    summary: (raw.summary ?? "Analysis complete.").toString().slice(0, 180),
    explanation: raw.explanation?.toString() ?? "No explanation returned by the model.",
    checks,
    recommendations: (raw.recommendations ?? []).slice(0, 4),
    engine,
  };
}

function clampScore(value: unknown, fallback = 60): number {
  const asNumber = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(asNumber)) return fallback;
  return Math.max(0, Math.min(100, Math.round(asNumber)));
}

function makeReportId(): string {
  // Human-scannable; the entropy is fine for a client-side identifier.
  return `an_${Math.random().toString(36).slice(2, 8)}`;
}

export async function runAnalysis(input: AnalyzeMediaInput): Promise<AnalysisReport> {
  if (!input.dataBase64) {
    throw new AppError("Missing media payload", {
      userMessage: "The uploaded file was empty. Please try another file.",
      statusCode: 400,
      code: "empty_payload",
    });
  }

  const config = getServerConfig();
  const traceId = logger.newTraceId();

  logger.info("analysis_start", {
    traceId,
    fileType: input.fileType,
    bytes: input.fileSize,
    mime: input.mimeType,
    backend: config.detectionBackendUrl ? "python" : "gemini",
  });

  // Preferred path: our own Python detection backend (real OpenCV / MediaPipe /
  // InsightFace / Whisper / HF models). Falls back to Gemini
  // when the operator hasn't deployed one yet.
  if (config.detectionBackendUrl) {
    const { runBackendAnalysis } = await import("./backend-client.server");
    return runBackendAnalysis({
      fileName: input.fileName,
      fileType: input.fileType,
      mimeType: input.mimeType,
      dataBase64: input.dataBase64,
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.analysisTimeoutMs);

  try {
    const content = await postChatCompletion({
      model: config.analysisModel,
      responseFormat: "json_object",
      signal: controller.signal,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: buildAnalysisPrompt(input.fileType) },
            buildMediaContent(input),
          ],
        },
      ],
    });

    const raw = parseModelJson(content);
    const engine = `truthlens-v2.0 · ${config.analysisModel} · weighted-ensemble`;
    const report = assembleReport(input, raw, engine);

    logger.info("analysis_ok", {
      traceId,
      reportId: report.id,
      trust: report.trustScore,
      verdict: report.verdict,
    });

    return report;
  } finally {
    clearTimeout(timeout);
  }
}
