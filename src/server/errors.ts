/**
 * Base class for application errors we're willing to surface to a user.
 *
 * Anything thrown as `AppError` (or subclass) gets its message forwarded to
 * the client verbatim. Anything else is treated as unexpected and gets a
 * generic message — see `toClientMessage`.
 */
export class AppError extends Error {
  readonly userMessage: string;
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, opts: { userMessage?: string; statusCode?: number; code?: string } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.userMessage = opts.userMessage ?? message;
    this.statusCode = opts.statusCode ?? 500;
    this.code = opts.code ?? "app_error";
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, { userMessage: message, statusCode: 400, code: "validation_error" });
  }
}

export class GatewayError extends AppError {
  constructor(message: string, statusCode = 502) {
    super(message, {
      userMessage: "The analysis engine returned an unexpected response. Try again in a moment.",
      statusCode,
      code: "gateway_error",
    });
  }
}

export class RateLimitError extends AppError {
  constructor() {
    super("AI gateway rate limit", {
      userMessage: "Too many requests right now — please wait a few seconds and try again.",
      statusCode: 429,
      code: "rate_limited",
    });
  }
}

export class QuotaExhaustedError extends AppError {
  constructor() {
    super("AI gateway quota exhausted", {
      userMessage: "AI credits are exhausted for this workspace.",
      statusCode: 402,
      code: "quota_exhausted",
    });
  }
}

/** Map anything (including non-Error throws) into a message safe to show a user. */
export function toClientMessage(error: unknown): string {
  if (error instanceof AppError) return error.userMessage;
  if (error instanceof Error && error.message) return "Something went wrong. Please try again.";
  return "Something went wrong. Please try again.";
}
