import { FileAudio, FileImage, FileVideo } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { AnalysisReport, MediaType } from "@/domain/analysis";
import { verdictColor } from "@/domain/analysis";

const MEDIA_ICONS: Record<MediaType, LucideIcon> = {
  image: FileImage,
  video: FileVideo,
  audio: FileAudio,
};

/**
 * Compact recent-activity list. Consumed by the dashboard; the history
 * page uses its own richer table.
 */
export function RecentVerifications({ reports }: { reports: AnalysisReport[] }) {
  if (reports.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No verifications yet — upload a file to see it here.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-border/50">
      {reports.map((report) => {
        const Icon = MEDIA_ICONS[report.fileType];
        const color = verdictColor(report.verdict);
        return (
          <li key={report.id} className="flex items-center gap-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5">
              <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{report.fileName}</div>
              <div className="text-xs text-muted-foreground font-mono">
                {new Date(report.timestamp).toLocaleDateString()}
              </div>
            </div>
            <div className="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${report.trustScore}%`, background: color }}
              />
            </div>
            <div className="w-10 text-right font-mono text-sm" style={{ color }}>
              {report.trustScore}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
