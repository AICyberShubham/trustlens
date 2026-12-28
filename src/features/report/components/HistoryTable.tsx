import { Link } from "@tanstack/react-router";
import { ArrowRight, FileAudio, FileImage, FileVideo } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { AnalysisReport, MediaType } from "@/domain/analysis";
import { verdictColor } from "@/domain/analysis";

const MEDIA_ICONS: Record<MediaType, LucideIcon> = {
  image: FileImage,
  video: FileVideo,
  audio: FileAudio,
};

export function HistoryTable({ reports }: { reports: AnalysisReport[] }) {
  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="grid grid-cols-[1fr_100px_100px_100px_40px] gap-4 px-5 py-3 text-xs font-mono uppercase tracking-wide text-muted-foreground border-b border-border/50">
        <div>File</div>
        <div className="text-right">Score</div>
        <div className="text-right">Risk</div>
        <div className="text-right">Date</div>
        <div />
      </div>
      <ul>
        {reports.map((report) => (
          <HistoryRow key={report.id} report={report} />
        ))}
      </ul>
    </div>
  );
}

function HistoryRow({ report }: { report: AnalysisReport }) {
  const Icon = MEDIA_ICONS[report.fileType];
  const color = verdictColor(report.verdict);
  return (
    <li>
      <Link
        to="/results"
        search={{ id: report.id } as never}
        className="grid grid-cols-[1fr_100px_100px_100px_40px] gap-4 items-center px-5 py-4 hover:bg-white/[0.03] border-b border-border/30 last:border-0 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 shrink-0">
            <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">{report.fileName}</div>
            <div className="text-xs text-muted-foreground font-mono uppercase">
              {report.fileType} · {report.id}
            </div>
          </div>
        </div>
        <div className="text-right font-mono font-semibold" style={{ color }}>
          {report.trustScore}
        </div>
        <div className="text-right">
          <span className="text-xs font-mono uppercase" style={{ color }}>
            {report.verdictLabel}
          </span>
        </div>
        <div className="text-right text-xs text-muted-foreground font-mono">
          {new Date(report.timestamp).toLocaleDateString()}
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground justify-self-end" aria-hidden />
      </Link>
    </li>
  );
}
