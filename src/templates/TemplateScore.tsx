"use client";

import { useEffect, useState } from "react";
import { SYNCED } from "@/account/AccountSync";
import study from "@/study/study.module.css";
import { VOCAB_CHANGED } from "@/vocab/deck";
import { getPref } from "@/vocab/prefs";
import { TEMPLATE_SCORES_KEY } from "./recall";

/** Your best memory-exercise score for a template, or nothing if you haven't tried it. */
export function TemplateScore({ id }: { id: string }) {
  const [best, setBest] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => void getPref<Record<string, number>>(TEMPLATE_SCORES_KEY).then((s) => alive && setBest(s?.[id] ?? null));
    load();
    window.addEventListener(VOCAB_CHANGED, load);
    window.addEventListener(SYNCED, load);
    return () => {
      alive = false;
      window.removeEventListener(VOCAB_CHANGED, load);
      window.removeEventListener(SYNCED, load);
    };
  }, [id]);
  if (best === null) return null;
  return <span className={`${study.badge} ${best >= 80 ? study.ok : ""}`}>Memorised {best}%</span>;
}
