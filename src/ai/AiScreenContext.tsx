"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

export type ScreenNow = { path: string; summary: string | null };
type Store = { get(): ScreenNow; setPath(path: string): void; set(owner: object, summary: string | null): void; clear(owner: object): void };

const noop: Store = { get: () => ({ path: "", summary: null }), setPath: () => {}, set: () => {}, clear: () => {} };
const AiScreenContext = createContext<Store>(noop);

/** Holds what the current page says is on screen, for the assistant. Nothing re-renders when it changes. */
export function AiScreenProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [store] = useState<Store>(() => {
    let current: { owner: object; summary: string | null } | null = null;
    let path = "";
    return {
      get: () => ({ path, summary: current?.summary ?? null }),
      setPath: (p) => {
        path = p;
      },
      set: (owner, summary) => {
        current = { owner, summary };
      },
      clear: (owner) => {
        if (current?.owner === owner) current = null;
      },
    };
  });
  useEffect(() => {
    store.setPath(pathname);
  }, [store, pathname]);
  return <AiScreenContext.Provider value={store}>{children}</AiScreenContext.Provider>;
}

/** A page publishes a short summary of what is on screen; it is cleared on unmount. */
export function useAiScreen(summary: string | null) {
  const store = useContext(AiScreenContext);
  const owner = useRef({});
  useEffect(() => {
    store.set(owner.current, summary);
  }, [store, summary]);
  useEffect(() => {
    const o = owner.current;
    return () => store.clear(o);
  }, [store]);
}

/** The current page and its summary, read when a message is sent. */
export function useAiScreenReader(): () => ScreenNow {
  return useContext(AiScreenContext).get;
}
