import { motion } from "framer-motion";
import { Loader2, Sparkles, Volume2, VolumeX } from "lucide-react";

import type { AnalysisReport } from "@/domain/analysis";

import { useVoicePlayback } from "../hooks/useVoicePlayback";

interface VoiceAnalystProps {
  report: AnalysisReport;
  autoPlay?: boolean;
}

/**
 * Card that reads the report aloud. State machine lives in
 * `useVoicePlayback`; this component is presentation-only.
 */
export function VoiceAnalyst({ report, autoPlay = true }: VoiceAnalystProps) {
  const { state, error, play, stop } = useVoicePlayback({ report, autoPlay });

  const statusText =
    state === "loading"
      ? "Synthesizing spoken report…"
      : state === "playing"
        ? "Reading analysis aloud"
        : state === "error"
          ? error ?? "Voice synthesis unavailable."
          : "Tap play to hear the full explainable report.";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-5 flex items-center gap-4"
      role="region"
      aria-label="TruthLens voice analyst"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyber-purple to-cyber-pink shrink-0">
        <Sparkles className="h-5 w-5 text-white" aria-hidden />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">TruthLens Voice Analyst</div>
        <div className="text-xs text-muted-foreground truncate" aria-live="polite">
          {statusText}
        </div>
      </div>
      <button
        type="button"
        onClick={state === "playing" ? stop : play}
        disabled={state === "loading"}
        className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/5 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
      >
        <PlaybackIcon state={state} />
        {state === "playing" ? "Stop" : "Play"}
      </button>
    </motion.div>
  );
}

function PlaybackIcon({ state }: { state: ReturnType<typeof useVoicePlayback>["state"] }) {
  if (state === "loading") return <Loader2 className="h-4 w-4 animate-spin" aria-hidden />;
  if (state === "playing") return <VolumeX className="h-4 w-4" aria-hidden />;
  return <Volume2 className="h-4 w-4" aria-hidden />;
}
