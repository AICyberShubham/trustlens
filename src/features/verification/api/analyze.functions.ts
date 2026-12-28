/**
 * Server-function transport for the verification pipeline.
 *
 * Keep this file thin: it validates the wire payload and hands off to the
 * service layer. All model/prompt logic lives in `src/server/analysis`.
 */

import { createServerFn } from "@tanstack/react-start";

import type { AnalysisReport, MediaType } from "@/domain/analysis";
import { toClientMessage } from "@/server/errors";
import { logger } from "@/server/logger.server";
import { runAnalysis, type AnalyzeMediaInput } from "@/server/analysis/service.server";

const MEDIA_TYPES: readonly MediaType[] = ["image", "video", "audio"];

function validateAnalyzeInput(raw: unknown): AnalyzeMediaInput {
  const input = (raw ?? {}) as Record<string, unknown>;

  const dataBase64 = typeof input.dataBase64 === "string" ? input.dataBase64 : "";
  if (!dataBase64) throw new Error("Missing file data");

  const fileType = input.fileType as MediaType;
  if (!MEDIA_TYPES.includes(fileType)) throw new Error("Invalid fileType");

  return {
    fileName: String(input.fileName ?? "upload"),
    fileType,
    fileSize: Number(input.fileSize ?? 0),
    mimeType: String(input.mimeType ?? ""),
    dataBase64,
  };
}

export const analyzeMedia = createServerFn({ method: "POST" })
  .validator(validateAnalyzeInput)
  .handler(async ({ data }): Promise<AnalysisReport> => {
    try {
      return await runAnalysis(data);
    } catch (error) {
      logger.error("analyze_media_failed", {
        fileType: data.fileType,
        message: error instanceof Error ? error.message : String(error),
      });
      throw new Error(toClientMessage(error));
    }
  });
