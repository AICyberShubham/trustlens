import type { AnalysisReport } from "@/domain/analysis";

/**
 * localStorage-backed report storage.
 *
 * We accept the risk of clobbered writes / stale reads across tabs — this is
 * a demo, not a real database. When we swap this for a real backend the
 * function signatures stay identical, so callers won't change.
 */

const HISTORY_KEY = "truthlens_history";
const LAST_KEY = "truthlens_last";
const MAX_HISTORY = 20;

function isBrowser(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

function safeRead<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function loadHistory(): AnalysisReport[] {
  return safeRead<AnalysisReport[]>(HISTORY_KEY, []);
}

export function loadLastReport(): AnalysisReport | null {
  return safeRead<AnalysisReport | null>(LAST_KEY, null);
}

export function findReport(id: string | undefined): AnalysisReport | null {
  if (!id) return loadLastReport();
  const last = loadLastReport();
  if (last?.id === id) return last;
  return loadHistory().find((r) => r.id === id) ?? null;
}

export function saveReport(report: AnalysisReport): void {
  if (!isBrowser()) return;
  try {
    const previous = loadHistory();
    // De-dup by id in case the same file is re-analyzed within the window.
    const next = [report, ...previous.filter((r) => r.id !== report.id)].slice(0, MAX_HISTORY);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    window.localStorage.setItem(LAST_KEY, JSON.stringify(report));
  } catch {
    // Quota exceeded — skip silently. The report is still on-screen.
  }
}

export function clearHistory(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(HISTORY_KEY);
  window.localStorage.removeItem(LAST_KEY);
}
