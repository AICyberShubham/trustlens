import { motion } from "framer-motion";
import { Check, Loader2, ShieldCheck } from "lucide-react";

interface ScanProgressProps {
  fileName: string;
  stages: readonly string[];
  stageIndex: number;
}

/**
 * The animated "we're scanning your file" panel. Progress is driven by the
 * calling hook — this component is purely presentational.
 */
export function ScanProgress({ fileName, stages, stageIndex }: ScanProgressProps) {
  const percent = Math.min(100, ((stageIndex + 1) / stages.length) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="mt-10 glass-strong rounded-xl p-8 sm:p-10 relative overflow-hidden"
      role="status"
      aria-live="polite"
    >
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: "var(--gradient-cyber)" }} />

      <div className="flex items-center gap-4">
        <div
          className="relative flex h-12 w-12 items-center justify-center rounded-2xl animate-pulse-glow"
          style={{ background: "var(--gradient-cyber)" }}
        >
          <ShieldCheck className="h-6 w-6 text-white" aria-hidden />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-medium uppercase tracking-wide text-cyber-cyan">
            Secure scan in progress
          </div>
          <div className="text-base font-semibold truncate">{fileName}</div>
        </div>
        <div className="ml-auto text-right">
          <div className="text-2xl font-semibold tabular-nums">{Math.round(percent)}%</div>
          <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            complete
          </div>
        </div>
      </div>

      <div
        className="mt-6 h-1.5 w-full rounded-full bg-white/5 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.5 }}
          style={{ background: "var(--gradient-cyber)" }}
        />
      </div>

      <ol className="mt-8 space-y-2.5">
        {stages.map((label, index) => {
          const done = index < stageIndex;
          const active = index === stageIndex;
          return (
            <motion.li
              key={label}
              initial={{ opacity: 0.6 }}
              animate={{ opacity: done || active ? 1 : 0.5 }}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                active ? "bg-white/[0.04]" : ""
              }`}
            >
              <StageMarker index={index} active={active} done={done} />
              <span
                className={`text-sm ${
                  done ? "text-foreground/80" : active ? "text-foreground font-medium" : "text-muted-foreground"
                }`}
              >
                {label}
              </span>
              {done && (
                <span className="ml-auto text-[10px] font-medium uppercase tracking-wide text-success">
                  done
                </span>
              )}
              {active && (
                <span className="ml-auto text-[10px] font-medium uppercase tracking-wide text-cyber-cyan">
                  running
                </span>
              )}
            </motion.li>
          );
        })}
      </ol>
    </motion.div>
  );
}

function StageMarker({ index, active, done }: { index: number; active: boolean; done: boolean }) {
  const base = "flex h-7 w-7 items-center justify-center rounded-full text-xs shrink-0";
  if (done) {
    return (
      <div className={`${base} bg-success/15 text-success ring-1 ring-success/30`}>
        <Check className="h-3.5 w-3.5" aria-hidden />
      </div>
    );
  }
  if (active) {
    return (
      <div className={`${base} text-white`} style={{ background: "var(--gradient-cyber)" }}>
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
      </div>
    );
  }
  return (
    <div className={`${base} bg-white/[0.04] text-muted-foreground ring-1 ring-border`}>
      {index + 1}
    </div>
  );
}
