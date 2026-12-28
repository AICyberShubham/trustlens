import { motion } from "framer-motion";
import { AlertTriangle, Check, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { CheckResult, CheckStatus } from "@/domain/analysis";

const STATUS_META: Record<
  CheckStatus,
  { color: string; Icon: LucideIcon; sr: string }
> = {
  pass: { color: "var(--success)", Icon: Check, sr: "Passed" },
  warn: { color: "var(--warning)", Icon: AlertTriangle, sr: "Warning" },
  fail: { color: "var(--danger)", Icon: X, sr: "Failed" },
};

export function ChecksTimeline({ checks }: { checks: CheckResult[] }) {
  return (
    <section aria-label="Analysis timeline" className="glass rounded-2xl p-6">
      <header className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold">Analysis Timeline</h3>
          <p className="text-sm text-muted-foreground">
            Every check the Trust Engine ran, with evidence.
          </p>
        </div>
        <div className="text-xs font-mono text-muted-foreground">{checks.length} CHECKS</div>
      </header>

      <ol className="relative border-l border-border/60 space-y-6 pl-6">
        {checks.map((check, i) => (
          <CheckRow key={check.id} check={check} index={i} />
        ))}
      </ol>
    </section>
  );
}

function CheckRow({ check, index }: { check: CheckResult; index: number }) {
  const { color, Icon, sr } = STATUS_META[check.status];
  return (
    <motion.li
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.6) }}
      className="relative"
    >
      <span
        className="absolute -left-[34px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-background"
        style={{ background: color, color: "black" }}
        aria-label={sr}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h4 className="font-medium">{check.name}</h4>
          <div className="text-[10px] font-mono uppercase tracking-wide text-muted-foreground">
            {check.category} · weight {(check.weight * 100).toFixed(0)}%
          </div>
        </div>
        <span className="text-xs font-mono" style={{ color }}>
          {check.score}/100
        </span>
      </div>

      <div className="mt-2 h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${check.score}%`, background: color }}
        />
      </div>

      <p className="text-sm mt-2 text-foreground/80 bg-white/[0.03] border border-border/50 rounded-lg px-3 py-2">
        {check.evidence}
      </p>
    </motion.li>
  );
}
