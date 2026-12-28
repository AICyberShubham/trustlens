import { AlertTriangle, HelpCircle, ShieldAlert, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { verdictColor, type VerdictLevel } from "@/domain/analysis";

const ICONS: Record<VerdictLevel, LucideIcon> = {
  likely_authentic: ShieldCheck,
  needs_verification: HelpCircle,
  likely_ai_generated: AlertTriangle,
  high_risk: ShieldAlert,
};

/** Verdict pill — icon + label + verdict color. */
export function VerdictBadge({ verdict, label }: { verdict: VerdictLevel; label: string }) {
  const Icon = ICONS[verdict];
  const color = verdictColor(verdict);
  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1"
      style={{ color }}
    >
      <Icon className="h-4 w-4" aria-hidden />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
