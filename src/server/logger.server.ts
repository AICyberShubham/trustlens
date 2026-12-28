/**
 * Minimal structured logger. We log JSON to stdout so Cloudflare's log
 * dashboard renders each field as a column.
 *
 * TODO: swap for pino once we're actually shipping — the extra
 * dependency isn't worth it yet. Trace IDs are also faked (random hex)
 * until we plumb through the CF request id header.
 */

type Level = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const MIN_LEVEL: Level = (process.env.LOG_LEVEL as Level | undefined) ?? "info";

function emit(level: Level, message: string, extra?: Record<string, unknown>): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[MIN_LEVEL]) return;
  const line = {
    level,
    time: new Date().toISOString(),
    msg: message,
    ...extra,
  };
  // Cloudflare's `console.log` streams to their dashboard — using it
  // directly is fine here; we'd swap to a real transport later.
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(line));
}

export const logger = {
  debug: (msg: string, extra?: Record<string, unknown>) => emit("debug", msg, extra),
  info: (msg: string, extra?: Record<string, unknown>) => emit("info", msg, extra),
  warn: (msg: string, extra?: Record<string, unknown>) => emit("warn", msg, extra),
  error: (msg: string, extra?: Record<string, unknown>) => emit("error", msg, extra),
  /** Best-effort short id so we can correlate logs from one request. */
  newTraceId: () => Math.random().toString(16).slice(2, 10),
};

export type Logger = typeof logger;
