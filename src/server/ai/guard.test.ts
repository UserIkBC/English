import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getSession = vi.fn();
const query = vi.fn();
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/server/auth", () => ({ auth: { api: { getSession: (...a: unknown[]) => getSession(...a) } } }));
vi.mock("@/server/db", () => ({ pool: { query: (...a: unknown[]) => query(...a) } }));

const { aiGuard } = await import("./guard");

beforeEach(() => {
  getSession.mockReset();
  query.mockReset();
  vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "k");
  vi.stubEnv("AI_DAILY_LIMIT", "2");
});
afterEach(() => vi.unstubAllEnvs());

describe("aiGuard", () => {
  it("returns 401 without a session", async () => {
    getSession.mockResolvedValue(null);
    const g = await aiGuard();
    expect(g.ok).toBe(false);
    if (!g.ok) expect(g.response.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  it("returns 503 without a key", async () => {
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "");
    getSession.mockResolvedValue({ user: { id: "u1" } });
    const g = await aiGuard();
    if (!g.ok) expect(g.response.status).toBe(503);
    else throw new Error("expected refusal");
    expect(query).not.toHaveBeenCalled();
  });

  it("returns 429 over the limit", async () => {
    getSession.mockResolvedValue({ user: { id: "u1" } });
    query.mockResolvedValue({ rows: [] });
    const g = await aiGuard();
    if (!g.ok) expect(g.response.status).toBe(429);
    else throw new Error("expected refusal");
  });

  it("lets a call through and counts it", async () => {
    getSession.mockResolvedValue({ user: { id: "u1" } });
    query.mockResolvedValue({ rows: [{ count: 1 }] });
    expect(await aiGuard()).toEqual({ ok: true, userId: "u1" });
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][1]).toEqual(["u1", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), 2]);
  });
});
