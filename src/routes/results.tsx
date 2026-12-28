import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Download } from "lucide-react";

import type { AnalysisReport } from "@/domain/analysis";
import { ChecksTimeline } from "@/features/report/components/ChecksTimeline";
import {
  ExplanationCard,
  RecommendationsCard,
  TechnicalReport,
} from "@/features/report/components/ReportSidebar";
import { TrustSummary } from "@/features/report/components/TrustSummary";
import { DEMO_REPORTS } from "@/features/report/data/demo";
import { findReport } from "@/features/report/lib/storage";
import { VoiceAnalyst } from "@/features/voice/components/VoiceAnalyst";
import { ErrorBoundary } from "@/shared/ui/ErrorBoundary";
import { Skeleton, SkeletonText } from "@/shared/ui/Skeleton";
import { formatDateTime } from "@/shared/format";

interface ResultsSearch {
  id?: string;
}

export const Route = createFileRoute("/results")({
  validateSearch: (search: Record<string, unknown>): ResultsSearch => ({
    id: typeof search.id === "string" ? search.id : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Verification Result — TruthLens AI" },
      { name: "description", content: "Explainable trust score with full analysis timeline." },
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const { id } = Route.useSearch();
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [isHydrating, setHydrating] = useState(true);

  useEffect(() => {
    // Storage is browser-only; fall back to the demo fixture so the demo
    // route still renders something meaningful on a fresh install.
    const stored = findReport(id) ?? DEMO_REPORTS.find((r) => r.id === id) ?? (id ? null : (DEMO_REPORTS[0] ?? null));
    setReport(stored);
    setHydrating(false);
  }, [id]);

  if (isHydrating) return <ResultsSkeleton />;
  if (!report) {
    return (
      <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="text-2xl font-semibold">Report not found</h1>
        <p className="text-muted-foreground mt-2">
          We couldn't find a report with that id. Try running a new verification.
        </p>
        <Link
          to="/upload"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" /> Verify a file
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center justify-between mb-8">
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> Verify another
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
        >
          <Download className="h-4 w-4" aria-hidden /> Download report
        </button>
      </div>

      <header className="mb-6">
        <div className="text-xs font-mono uppercase tracking-wide text-muted-foreground">
          Report · {report.id}
        </div>
        <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight break-all">
          {report.fileName}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Analyzed {formatDateTime(report.timestamp)} · {report.fileType.toUpperCase()} · {report.engine}
        </p>
      </header>

      <TrustSummary report={report} />

      <div className="mt-6">
        {/* Voice synthesis is a "nice to have" — never let it take down the page. */}
        <ErrorBoundary label="Voice analyst">
          <VoiceAnalyst report={report} />
        </ErrorBoundary>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ChecksTimeline checks={report.checks} />
        </div>
        <aside className="lg:col-span-2 space-y-6">
          <ExplanationCard report={report} />
          <RecommendationsCard recommendations={report.recommendations} />
          <TechnicalReport report={report} />
        </aside>
      </div>
    </section>
  );
}

function ResultsSkeleton() {
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="h-60 w-full rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-5">
        <Skeleton className="h-96 lg:col-span-3 rounded-2xl" />
        <div className="lg:col-span-2 space-y-6">
          <div className="glass rounded-2xl p-6">
            <SkeletonText />
          </div>
          <div className="glass rounded-2xl p-6">
            <SkeletonText />
          </div>
        </div>
      </div>
    </section>
  );
}
