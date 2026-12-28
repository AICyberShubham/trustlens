import { useCallback, useState } from "react";
import { useNavigate } from "@tanstack/react-router";

import type { AnalysisReport, MediaType } from "@/domain/analysis";
import {
  detectMediaType,
  encodeFileRaw,
  encodeImageDownscaled,
  extractRepresentativeVideoFrame,
} from "@/shared/media/encode";

import { analyzeMedia } from "../api/analyze.functions";
import { saveReport } from "@/features/report/lib/storage";
import { STAGES_BY_MEDIA_TYPE } from "../lib/stages";

/**
 * Upload cap for the demo. We could stream chunks but the model's context
 * budget is the real ceiling anyway; keeping the client-side limit tight
 * gives users a clear error instead of an opaque 413 from the gateway.
 */
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/** Roughly how long each stage animation dwells. Purely cosmetic. */
const STAGE_INTERVAL_MS = 700;

interface VerificationState {
  file: File | null;
  mediaType: MediaType;
  stageIndex: number;
  isScanning: boolean;
  error: string | null;
}

const INITIAL_STATE: VerificationState = {
  file: null,
  mediaType: "image",
  stageIndex: 0,
  isScanning: false,
  error: null,
};

/**
 * Orchestrates the client-side pipeline:
 *  1. detect media type + validate size
 *  2. encode payload (downscale image / grab video frame / raw audio)
 *  3. call the analyze server function
 *  4. persist to history
 *  5. animate stage progress while we wait
 *
 * Kept as a hook (not a react-query mutation) because it drives three
 * pieces of coupled UI state at once — a mutation would just push that
 * state into more `onMutate`/`onSettled` callbacks.
 */
export function useVerification() {
  const navigate = useNavigate();
  const [state, setState] = useState<VerificationState>(INITIAL_STATE);

  const patch = useCallback((partial: Partial<VerificationState>) => {
    setState((prev) => ({ ...prev, ...partial }));
  }, []);

  const startAnalysis = useCallback(
    async (file: File) => {
      const mediaType = detectMediaType(file);
      patch({ file, mediaType, isScanning: true, error: null, stageIndex: 0 });

      if (file.size > MAX_UPLOAD_BYTES) {
        patch({
          isScanning: false,
          error: `File too large — this demo caps uploads at ${MAX_UPLOAD_BYTES / (1024 * 1024)}MB.`,
        });
        return;
      }

      const stages = STAGES_BY_MEDIA_TYPE[mediaType];
      let analysisDone = false;
      let report: AnalysisReport | null = null;
      let failure: string | null = null;

      // Cosmetic stage ticker. We deliberately stall on the last stage
      // until the real analysis resolves — that way we never "finish"
      // before the server does.
      const stagesFinishedPromise = new Promise<void>((resolve) => {
        let i = 0;
        const tick = window.setInterval(() => {
          i += 1;
          if (i >= stages.length - 1) {
            window.clearInterval(tick);
            patch({ stageIndex: stages.length - 1 });
            const wait = window.setInterval(() => {
              if (analysisDone) {
                window.clearInterval(wait);
                resolve();
              }
            }, 100);
          } else {
            patch({ stageIndex: i });
          }
        }, STAGE_INTERVAL_MS);
      });

      try {
        const payload = await encodePayload(file, mediaType);
        report = await analyzeMedia({
          data: {
            fileName: file.name,
            fileType: mediaType,
            fileSize: file.size,
            mimeType: payload.mime,
            dataBase64: payload.base64,
          },
        });
      } catch (err) {
        failure = err instanceof Error ? err.message : "Analysis failed";
      } finally {
        analysisDone = true;
      }

      await stagesFinishedPromise;

      if (failure || !report) {
        patch({ isScanning: false, error: failure ?? "Analysis failed" });
        return;
      }

      saveReport(report);
      const finalReport = report;
      // Small pause so the "complete" visual state is legible.
      window.setTimeout(() => {
        navigate({ to: "/results", search: { id: finalReport.id } as never });
      }, 350);
    },
    [navigate, patch],
  );

  return {
    ...state,
    stages: STAGES_BY_MEDIA_TYPE[state.mediaType],
    startAnalysis,
  };
}

async function encodePayload(
  file: File,
  mediaType: MediaType,
): Promise<{ base64: string; mime: string }> {
  switch (mediaType) {
    case "image":
      return encodeImageDownscaled(file);
    case "video":
      return extractRepresentativeVideoFrame(file);
    case "audio":
      return { base64: await encodeFileRaw(file), mime: file.type || "audio/wav" };
  }
}
