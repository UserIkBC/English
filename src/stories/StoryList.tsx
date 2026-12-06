"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Scene } from "@/content/schema/story";
import { StoryCover } from "./StoryCover";
import { STORY_READ, getReadStories } from "./reads";
import styles from "./story.module.css";

export type StoryCard = { id: string; title: string; level: string; theme: string; summary: string; minutes: number; scene: Scene };

/** Tarjetas de las historias con portada, tema, nivel, minutos y si ya está leída. */
export function StoryList({ stories }: { stories: StoryCard[] }) {
  const [read, setRead] = useState<Set<string>>(new Set());
  useEffect(() => {
    const load = () => setRead(getReadStories());
    const t = setTimeout(load, 0);
    window.addEventListener(STORY_READ, load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(STORY_READ, load);
    };
  }, []);

  return (
    <ul className={styles.grid}>
      {stories.map((s) => (
        <li key={s.id}>
          <Link href={`/read/${s.id}`} className={styles.storyCard}>
            <div className={styles.storyCover}>
              <StoryCover scene={s.scene} />
              {read.has(s.id) && <span className={styles.readBadge}>Read ✓</span>}
            </div>
            <div className={styles.storyBody}>
              <p className={styles.meta}>
                {s.theme} · {s.level} · {s.minutes} min
              </p>
              <h2 className={styles.storyTitle}>{s.title}</h2>
              <p className={styles.storySummary}>{s.summary}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
