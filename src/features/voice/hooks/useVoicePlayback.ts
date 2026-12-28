import { useCallback, useEffect, useState } from "react";

import type { AnalysisReport } from "@/domain/analysis";

import { buildVoiceScript } from "../lib/script";

export type VoicePlaybackState = "idle" | "loading" | "playing" | "error";

interface UseVoicePlaybackOptions {
  report: AnalysisReport;
  autoPlay?: boolean;
}

// Uses the browser's own speech engine, so no API key or network call needed.
export function useVoicePlayback({ report, autoPlay = true }: UseVoicePlaybackOptions) {
  const [state, setState] = useState<VoicePlaybackState>("idle");
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel();
    setState("idle");
  }, []);

  const play = useCallback(() => {
    if (!window.speechSynthesis) {
      setState("error");
      setError("This browser can't read text aloud.");
      return;
    }
    window.speechSynthesis.cancel();
    setError(null);

    const speech = new SpeechSynthesisUtterance(buildVoiceScript(report));
    speech.lang = "en-US";
    speech.onstart = () => setState("playing");
    speech.onend = () => setState("idle");
    speech.onerror = () => setState("idle");
    window.speechSynthesis.speak(speech);
  }, [report]);

  useEffect(() => {
    if (autoPlay) play();
    return () => window.speechSynthesis?.cancel();
  }, [autoPlay, play]);

  return { state, error, play, stop };
}
