import "server-only";
import { aiConfig } from "./config";
import { madridDay } from "./usage";

/** The Madrid day on which the main model ran out of its daily quota; until it ends, requests go straight to the fallback. */
let mainOutOn: string | null = null;

export function resetMainModelQuota(): void {
  mainOutOn = null;
}

type Obj = { statusCode?: unknown; lastError?: unknown; cause?: unknown; message?: unknown; responseBody?: unknown };

/** True for Google's "quota exhausted" answer, however the SDK wraps it. */
export function isQuotaError(e: unknown, depth = 0): boolean {
  if (!e || typeof e !== "object" || depth > 4) return false;
  const o = e as Obj;
  if (o.statusCode === 429) return true;
  if (typeof o.message === "string" && /RESOURCE_EXHAUSTED/i.test(o.message)) return true;
  return isQuotaError(o.lastError, depth + 1) || isQuotaError(o.cause, depth + 1);
}

/** True when Google's quota error is the daily one (its quota id says "PerDay"); otherwise it is a per-minute limit. */
export function isDailyQuota(e: unknown, depth = 0): boolean {
  if (!e || typeof e !== "object" || depth > 4) return false;
  const o = e as Obj;
  for (const t of [o.message, o.responseBody]) if (typeof t === "string" && /PerDay/i.test(t)) return true;
  return isDailyQuota(o.lastError, depth + 1) || isDailyQuota(o.cause, depth + 1);
}

/** Thrown when the model gives no answer in time (it may not even have accepted the request). */
export class NoAnswerInTime extends Error {
  constructor() {
    super("The model did not answer in time");
    this.name = "NoAnswerInTime";
  }
}

type Named = Obj & { name?: unknown };

/** True when Google is overloaded ("high demand", 503) or did not answer in time. */
export function isBusyError(e: unknown, depth = 0): boolean {
  if (!e || typeof e !== "object" || depth > 4) return false;
  const o = e as Named;
  if (o.statusCode === 503) return true;
  if (o.name === "NoAnswerInTime" || o.name === "TimeoutError") return true;
  if (typeof o.message === "string" && /high demand|overloaded|UNAVAILABLE/i.test(o.message)) return true;
  return isBusyError(o.lastError, depth + 1) || isBusyError(o.cause, depth + 1);
}

/** Runs with the main model; when Google is out of quota or busy, once more with the fallback model if another call is allowed. */
export async function withFallback<T>(
  run: (modelId: string) => Promise<T>,
  onExtraCall: () => Promise<boolean>,
  cfg: { model: string; fallbackModel: string } = aiConfig(),
  now = Date.now(),
): Promise<T> {
  const fallbackOnly = cfg.fallbackModel !== cfg.model && mainOutOn === madridDay(now);
  if (fallbackOnly) return run(cfg.fallbackModel);
  try {
    return await run(cfg.model);
  } catch (e) {
    if (isQuotaError(e) && isDailyQuota(e)) mainOutOn = madridDay(now);
    if (!(isQuotaError(e) || isBusyError(e)) || cfg.fallbackModel === cfg.model || !(await onExtraCall())) throw e;
    return run(cfg.fallbackModel);
  }
}

const ERRORS = {
  auth: [401, "Sign in to use AI."],
  config: [503, "AI not configured."],
  limit: [429, "Daily AI limit reached — try again tomorrow."],
  "google-limit": [429, "Daily AI limit reached — try again tomorrow."],
  "google-rate": [429, "Too many AI requests right now — wait a minute and try again."],
  busy: [503, "Gemini is busy right now — try again in a minute."],
  failed: [502, "Couldn't get feedback, try again."],
} as const;

export type AiErrorKind = keyof typeof ERRORS;

/** The message for a failed call to Google. */
export const failureKind = (e: unknown): AiErrorKind =>
  isQuotaError(e) ? (isDailyQuota(e) ? "google-limit" : "google-rate") : isBusyError(e) ? "busy" : "failed";

/** The text for a chat answer that broke off. */
export function failureMessage(e: unknown): string {
  const kind = failureKind(e);
  return kind === "failed" ? "Couldn't get an answer, try again." : ERRORS[kind][1];
}

export function aiError(kind: AiErrorKind): Response {
  const [status, error] = ERRORS[kind];
  return Response.json({ error, kind }, { status });
}
