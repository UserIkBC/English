import { AddToNotes } from "@/notes/AddToNotes";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStories, getStory } from "@/content/load";
import { StoryCover } from "@/stories/StoryCover";
import { StoryReader } from "@/stories/StoryReader";
import ui from "@/components/ui/ui.module.css";
import styles from "@/stories/story.module.css";

export function generateStaticParams() {
  return getStories().map((s) => ({ id: s.id }));
}

export default async function StoryPage({ params }: PageProps<"/read/[id]">) {
  const { id } = await params;
  const story = getStory(id);
  if (!story) notFound();

  return (
    <main className="page">
      <Link href="/read" style={{ color: "var(--accent)", fontSize: 15, display: "inline-block", minHeight: 44, lineHeight: "44px" }}>
        ‹ Read
      </Link>
      <header className={styles.head}>
        <div className={styles.headCover}>
          <StoryCover scene={story.cover.scene} />
        </div>
        <p className={ui.eyebrow}>
          {story.theme} · {story.level} · {story.minutes} min
        </p>
        <h1 className={ui.title}>{story.title}</h1>
        <p className={ui.subtitle}>{story.summary}</p>
      </header>
      <div style={{ margin: "8px 0 16px" }}>
        <AddToNotes link={{ kind: "story", href: `/read/${story.id}`, label: story.title }} />
      </div>
      <StoryReader story={story} />
    </main>
  );
}
