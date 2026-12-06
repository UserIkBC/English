"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StoryCover } from "@/stories/StoryCover";
import type { StoryCard } from "@/stories/StoryList";
import { pickStoryOfDay } from "@/stories/daily";
import { STORY_READ, getReadStories } from "@/stories/reads";
import styles from "./home.module.css";

/** Tarjeta de Hoy: una historia por día, preferiblemente sin leer. Se elige en el cliente (fecha local y lecturas guardadas). */
export function StoryOfTheDay({ stories }: { stories: StoryCard[] }) {
  const [story, setStory] = useState<StoryCard | undefined>();
  useEffect(() => {
    const load = () => setStory(pickStoryOfDay(stories, getReadStories(), new Date()));
    const t = setTimeout(load, 0);
    window.addEventListener(STORY_READ, load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(STORY_READ, load);
    };
  }, [stories]);

  if (!story) {
    return <div className={`${styles.card} ${styles.story}`} aria-hidden="true"><div className={styles.cover} /></div>;
  }

  return (
    <Link href={`/read/${story.id}`} className={`${styles.card} ${styles.story}`}>
      <div className={styles.cover}>
        <StoryCover scene={story.scene} />
        <span className={styles.badge}>{story.level}</span>
      </div>
      <div className={styles.storyText}>
        <p className={styles.kicker}>Story of the day · {story.minutes} min</p>
        <h2 className={styles.storyTitle}>{story.title}</h2>
        <p className={styles.small}>{story.summary}</p>
      </div>
    </Link>
  );
}
