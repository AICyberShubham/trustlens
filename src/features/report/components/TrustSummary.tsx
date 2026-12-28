import type { AnalysisReport } from "@/domain/analysis";
import { riskLabelFor, verdictColor } from "@/domain/analysis";

import { TrustGauge } from "./TrustGauge";
import { VerdictBadge } from "./VerdictBadge";

/**
 * Composite hero card at the top of the report page. Gauge on the left,
 * verdict + stats on the right; stacks on mobile.
 */
export function TrustSummary({ report }: { report: AnalysisReport }) {
  const color = verdictColor(report.verdict);
  const risk = riskLabelFor(report.verdict);

  return (
    <div className="glass-strong rounded-xl p-6 sm:p-8 relative overflow-hidden">
      <div
        aria-hidden
        className="absolute -top-24 -right-24 h-64 w-64 rounded-full blur-3xl opacity-30"
        style={{ background: color }}
      />
      <div className="flex flex-col md:flex-row items-center gap-8">
        <TrustGauge score={report.trustScore} verdict={report.verdict} />
        <div className="flex-1 space-y-4 text-center md:text-left">
          <VerdictBadge verdict={report.verdict} label={report.verdictLabel} />
          <h2 className="text-2xl font-semibold">{report.summary}</h2>
          <div className="grid grid-cols-2 gap-3 max-w-md mx-auto md:mx-0">
            <StatBlock label="Confidence" value={`${report.confidence}%`} />
            <StatBlock label="Risk Level" value={risk} accent={color} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBlock({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl bg-white/5 border border-border/50 p-3">
      <div className="text-[10px] uppercase tracking-wide font-mono text-muted-foreground">
        {label}
      </div>
      <div className="text-lg font-semibold mt-0.5" style={accent ? { color: accent } : undefined}>
        {value}
      </div>
    </div>
  );
}
