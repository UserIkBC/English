import { afterEach, describe, expect, it, vi } from "vitest";
import { aiConfig } from "./config";
import { aiError, failureKind, failureMessage, isBusyError, isQuotaError, NoAnswerInTime, resetMainModelQuota, withFallback } from "./model";

const quota = Object.assign(new Error("Resource has been exhausted"), { statusCode: 429 });

afterEach(() => vi.unstubAllEnvs());

describe("aiConfig", () => {
  it("defaults to the flash aliases and a limit of 500", () => {
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "");
    vi.stubEnv("GEMINI_MODEL", "");
    vi.stubEnv("GEMINI_FALLBACK_MODEL", "");
    vi.stubEnv("AI_DAILY_LIMIT", "");
    expect(aiConfig()).toEqual({ configured: false, model: "gemini-flash-latest", fallbackModel: "gemini-flash-lite-latest", dailyLimit: 500 });
  });

  it("reads the environment", () => {
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "k");
    vi.stubEnv("GEMINI_MODEL", "m1");
    vi.stubEnv("GEMINI_FALLBACK_MODEL", "m2");
    vi.stubEnv("AI_DAILY_LIMIT", "7");
    expect(aiConfig()).toEqual({ configured: true, model: "m1", fallbackModel: "m2", dailyLimit: 7 });
  });
});

describe("isQuotaError", () => {
  it("recognises a 429 directly, wrapped, or by message", () => {
    expect(isQuotaError(quota)).toBe(true);
    expect(isQuotaError({ lastError: quota })).toBe(true);
    expect(isQuotaError({ cause: quota })).toBe(true);
    expect(isQuotaError(new Error("RESOURCE_EXHAUSTED: quota"))).toBe(true);
    expect(isQuotaError(new Error("boom"))).toBe(false);
    expect(isQuotaError(null)).toBe(false);
  });
});

describe("failureKind", () => {
  it("Google's daily quota and its per-minute limit get different messages", async () => {
    const daily = Object.assign(new Error("You exceeded your current quota."), {
      statusCode: 429,
      responseBody: '{"error":{"details":[{"violations":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}]}]}}',
    });
    const minute = Object.assign(new Error("You exceeded your current quota."), {
      statusCode: 429,
      responseBody: '{"error":{"details":[{"violations":[{"quotaId":"GenerateRequestsPerMinutePerProjectPerModel-FreeTier"}]}]}}',
    });
    expect(failureKind(daily)).toBe("google-limit");
    expect(failureKind({ lastError: daily })).toBe("google-limit");
    expect(failureKind(minute)).toBe("google-rate");
    expect(failureKind(quota)).toBe("google-rate");
    expect((await aiError("google-rate").json()).error).toBe("Too many AI requests right now — wait a minute and try again.");
    expect(failureMessage(minute)).toBe("Too many AI requests right now — wait a minute and try again.");
    expect(failureMessage(daily)).toBe("Daily AI limit reached — try again tomorrow.");
    expect(failureMessage(new Error("x"))).toBe("Couldn't get an answer, try again.");
  });
});

describe("isBusyError", () => {
  it("recognises Google's high-demand answer, a 503, and our own no-answer timeout", () => {
    const busy = Object.assign(new Error("This model is currently experiencing high demand. Spikes in demand are usually temporary."), { statusCode: 503 });
    expect(isBusyError(busy)).toBe(true);
    expect(isBusyError({ lastError: busy })).toBe(true);
    expect(isBusyError(new Error("The model is overloaded. Please try again later."))).toBe(true);
    expect(isBusyError(Object.assign(new Error("x"), { statusCode: 503 }))).toBe(true);
    expect(isBusyError(new NoAnswerInTime())).toBe(true);
    expect(isBusyError(new DOMException("timed out", "TimeoutError"))).toBe(true);
    expect(isBusyError({ cause: new DOMException("timed out", "TimeoutError") })).toBe(true);
    expect(isBusyError(new Error("bad"))).toBe(false);
    expect(isBusyError(quota)).toBe(false);
  });

  it("a busy error has its own message", async () => {
    const r = aiError("busy");
    expect(r.status).toBe(503);
    expect((await r.json()).error).toBe("Gemini is busy right now — try again in a minute.");
  });
});

describe("withFallback", () => {
  it("retries once with the fallback model when Google is busy", async () => {
    const used: string[] = [];
    const busy = Object.assign(new Error("high demand"), { statusCode: 503 });
    const out = await withFallback(
      async (id) => {
        used.push(id);
        if (used.length === 1) throw busy;
        return "ok";
      },
      async () => true,
      { model: "main", fallbackModel: "lite" },
    );
    expect(out).toBe("ok");
    expect(used).toEqual(["main", "lite"]);
  });

  it("retries once with the fallback model on a quota error", async () => {
    const used: string[] = [];
    const out = await withFallback(
      async (id) => {
        used.push(id);
        if (used.length === 1) throw quota;
        return "ok";
      },
      async () => true,
      { model: "main", fallbackModel: "lite" },
    );
    expect(out).toBe("ok");
    expect(used).toEqual(["main", "lite"]);
  });

  it("does not retry when the extra call is not allowed", async () => {
    const run = vi.fn(async () => {
      throw quota;
    });
    await expect(withFallback(run, async () => false, { model: "main", fallbackModel: "lite" })).rejects.toBe(quota);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("does not retry other errors", async () => {
    const run = vi.fn(async () => {
      throw new Error("bad");
    });
    await expect(withFallback(run, async () => true, { model: "main", fallbackModel: "lite" })).rejects.toThrow("bad");
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe("aiError", () => {
  it("uses the exact messages and status codes", async () => {
    const cases = [
      ["auth", 401, "Sign in to use AI."],
      ["config", 503, "AI not configured."],
      ["limit", 429, "Daily AI limit reached — try again tomorrow."],
      ["google-limit", 429, "Daily AI limit reached — try again tomorrow."],
      ["failed", 502, "Couldn't get feedback, try again."],
    ] as const;
    for (const [kind, status, error] of cases) {
      const r = aiError(kind);
      expect(r.status).toBe(status);
      expect(await r.json()).toEqual({ error, kind });
    }
  });
});

describe("withFallback after the main model runs out for the day", () => {
  const daily = Object.assign(new Error("You exceeded your current quota."), {
    statusCode: 429,
    responseBody: '{"error":{"details":[{"violations":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}]}]}}',
  });
  const cfg = { model: "main", fallbackModel: "lite" };
  afterEach(() => resetMainModelQuota());

  it("goes straight to the fallback model for the rest of the day, without spending an extra use", async () => {
    const day1 = Date.parse("2026-12-11T10:00:00Z");
    const used: string[] = [];
    const run = async (id: string) => {
      used.push(id);
      if (id === "main") throw daily;
      return "ok";
    };
    await withFallback(run, async () => true, cfg, day1);
    const extra = vi.fn(async () => true);
    await withFallback(run, extra, cfg, day1 + 3_600_000);
    expect(used).toEqual(["main", "lite", "lite"]);
    expect(extra).not.toHaveBeenCalled();
    // The next day (Madrid time) the main model is tried again.
    await withFallback(run, async () => true, cfg, day1 + 24 * 3_600_000);
    expect(used.slice(3)).toEqual(["main", "lite"]);
  });
});
