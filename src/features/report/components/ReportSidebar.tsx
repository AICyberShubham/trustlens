import { motion } from "framer-motion";
import { Info, ShieldCheck, Sparkles } from "lucide-react";

import type { AnalysisReport } from "@/domain/analysis";
import { riskLabelFor } from "@/domain/analysis";
import { formatBytes } from "@/shared/format";

/** Model-generated prose explaining the verdict. */
export function ExplanationCard({ report }: { report: AnalysisReport }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-6"
      aria-label="Explainable AI verdict"
    >
      <header className="flex items-center gap-2 mb-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyber-purple to-cyber-pink">
          <Sparkles className="h-4 w-4 text-white" aria-hidden />
        </div>
        <h3 className="font-semibold">Explainable AI Verdict</h3>
      </header>
      <p className="text-sm text-foreground/90 leading-relaxed">{report.explanation}</p>
    </motion.section>
  );
}

export function RecommendationsCard({ recommendations }: { recommendations: string[] }) {
  if (recommendations.length === 0) return null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 }}
      className="glass rounded-2xl p-6"
      aria-label="Recommended actions"
    >
      <header className="flex items-center gap-2 mb-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <ShieldCheck className="h-4 w-4 text-white" aria-hidden />
        </div>
        <h3 className="font-semibold">Recommended Actions</h3>
      </header>
      <ul className="space-y-2.5">
        {recommendations.map((r) => (
          <li key={r} className="flex gap-2 text-sm">
            <span className="text-cyber-cyan mt-0.5" aria-hidden>›</span>
            <span className="text-foreground/90">{r}</span>
          </li>
        ))}
      </ul>
    </motion.section>
  );
}

/**
 * Terminal-style dump of the report for the "download / copy" workflow.
 * Keeping the label formatting inline is fine — every field has different
 * width requirements and it isn't worth a lookup table.
 */
export function TechnicalReport({ report }: { report: AnalysisReport }) {
  const risk = riskLabelFor(report.verdict);
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="glass rounded-2xl p-6"
      aria-label="Technical report"
    >
      <header className="flex items-center gap-2 mb-3">
        <Info className="h-4 w-4 text-muted-foreground" aria-hidden />
        <h3 className="font-semibold text-sm">Technical Report</h3>
      </header>
      <pre className="text-[11px] font-mono text-muted-foreground bg-black/40 rounded-lg p-3 overflow-x-auto leading-relaxed">
{`report_id: ${report.id}
file:      ${report.fileName}
type:      ${report.fileType}
size:      ${formatBytes(report.fileSize)}
score:     ${report.trustScore}/100
conf:      ${report.confidence}%
verdict:   ${report.verdict}
risk:      ${risk}
engine:    ${report.engine}
checks:    ${report.checks.length}`}
      </pre>
    </motion.section>
  );
}
