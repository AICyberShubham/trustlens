import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileSearch } from "lucide-react";

import type { AnalysisReport } from "@/domain/analysis";
import { HistoryTable } from "@/features/report/components/HistoryTable";
import { DEMO_REPORTS } from "@/features/report/data/demo";
import { loadHistory } from "@/features/report/lib/storage";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "History — TruthLens AI" },
      { name: "description", content: "Every file you've verified with TruthLens AI." },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const [items, setItems] = useState<AnalysisReport[] | null>(null);

  useEffect(() => {
    // Merge the user's local history with the demo sample so a fresh install
    // still has something to click. Real accounts would skip the demo rows.
    const local = loadHistory();
    const merged = dedupById([...local, ...DEMO_REPORTS]);
    setItems(merged);
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
      <PageHeader
        eyebrow="Verification Log"
        title="History"
        description="All the files you've run through TruthLens."
      />

      {items === null ? (
        <div className="glass rounded-2xl h-40 animate-pulse" aria-busy />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-5 w-5" />}
          title="Nothing here yet"
          description="Once you verify a file, it'll show up in this log."
          action={
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white hover:opacity-90"
            >
              Verify a file
            </Link>
          }
        />
      ) : (
        <HistoryTable reports={items} />
      )}
    </section>
  );
}

function dedupById(reports: AnalysisReport[]): AnalysisReport[] {
  const seen = new Set<string>();
  return reports.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}
