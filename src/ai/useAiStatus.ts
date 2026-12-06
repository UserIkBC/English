"use client";

import { useCallback, useEffect, useState } from "react";

/** Fired after any AI call so the counters refresh. */
export const AI_USAGE_CHANGED = "english:ai-usage-changed";

export type AiState = "loading" | "signed-out" | "unconfigured" | "offline" | "ready" | "limit";

/** The message to show for a state where AI cannot be used (null when it can). */
export const AI_STATE_MESSAGE: Record<AiState, string | null> = {
  loading: null,
  ready: null,
  "signed-out": "Sign in to use AI.",
  unconfigured: "AI not configured.",
  offline: "Offline.",
  limit: "Daily AI limit reached — try again tomorrow.",
};

export function aiUsed() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AI_USAGE_CHANGED));
}

/** Whether AI can be used now, from GET /api/ai/status and the connection. */
export function useAiStatus(): { state: AiState; used: number; limit: number; refresh: () => void } {
  const [s, setS] = useState<{ state: AiState; used: number; limit: number }>({ state: "loading", used: 0, limit: 0 });

  const refresh = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setS((x) => ({ ...x, state: "offline" }));
      return;
    }
    try {
      const res = await fetch("/api/ai/status");
      const j = (await res.json()) as { signedIn: boolean; configured: boolean; used: number; limit: number };
      const state: AiState = !j.signedIn ? "signed-out" : !j.configured ? "unconfigured" : j.used >= j.limit ? "limit" : "ready";
      setS({ state, used: j.used, limit: j.limit });
    } catch {
      setS((x) => ({ ...x, state: "offline" }));
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const run = () => alive && void refresh();
    run();
    window.addEventListener(AI_USAGE_CHANGED, run);
    window.addEventListener("online", run);
    window.addEventListener("offline", run);
    return () => {
      alive = false;
      window.removeEventListener(AI_USAGE_CHANGED, run);
      window.removeEventListener("online", run);
      window.removeEventListener("offline", run);
    };
  }, [refresh]);

  return { ...s, refresh };
}
