"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { SYNCED } from "@/account/AccountSync";
import { Button } from "@/components/ui/Button";
import { NOTE_LIMITS } from "@/server/syncSchema";
import { CustomWordForm } from "@/vocab/CustomWordForm";
import { allTags, createNote, deleteNote, getNotes, NOTES_CHANGED, parseTags, searchNotes, updateNote, type Note } from "./notes";
import styles from "./notes.module.css";

const SAVE_AFTER_MS = 500;
const when = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const LINK_KIND: Record<NonNullable<Note["link"]>["kind"], string> = { word: "Word", story: "Story", exercise: "Exercise", writing: "Writing", speaking: "Speaking" };

/** The open note: edits save on their own shortly after you stop typing. */
function Editor({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const [title, setTitle] = useState(note.title);
  const [tags, setTags] = useState(note.tags.join(", "));
  const [body, setBody] = useState(note.body);
  const [confirm, setConfirm] = useState(false);
  const [toWord, setToWord] = useState(false);
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const edit = (next: { title?: string; tags?: string; body?: string }) => {
    if (next.title !== undefined) setTitle(next.title);
    if (next.tags !== undefined) setTags(next.tags);
    if (next.body !== undefined) setBody(next.body);
    setSaved(false);
    if (timer.current) clearTimeout(timer.current);
    const t = next.title ?? title;
    const g = next.tags ?? tags;
    const b = next.body ?? body;
    timer.current = setTimeout(() => {
      void updateNote(note.id, { title: t, body: b, tags: parseTags(g) }).then(() => setSaved(true));
    }, SAVE_AFTER_MS);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <section className={styles.editor} aria-label="Open note">
      <input className={styles.title} aria-label="Title" placeholder="Title" value={title} maxLength={NOTE_LIMITS.title} onChange={(e) => edit({ title: e.target.value })} />
      <input className={styles.tags} aria-label="Tags" placeholder="Tags, separated by commas" value={tags} onChange={(e) => edit({ tags: e.target.value })} />
      {note.link && (
        <p className={styles.link}>
          {LINK_KIND[note.link.kind]}: <Link href={note.link.href}>{note.link.label}</Link>
        </p>
      )}
      <textarea className={styles.body} aria-label="Note" placeholder="Write your note…" value={body} maxLength={NOTE_LIMITS.body} onChange={(e) => edit({ body: e.target.value })} />
      <div className={styles.actions}>
        <span className={styles.muted}>{saved ? `Saved · created ${when(note.createdAt)}` : "Saving…"}</span>
        <Button onClick={() => setToWord(!toWord)}>Make it a vocabulary word</Button>
        <Button onClick={() => setConfirm(true)}>Delete note</Button>
      </div>
      {confirm && (
        <div className={styles.confirm} role="alertdialog" aria-label="Delete this note?">
          <span>Delete this note? This can&apos;t be undone.</span>
          <Button
            variant="primary"
            onClick={async () => {
              await deleteNote(note.id);
              onDeleted();
            }}
          >
            Delete
          </Button>
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
        </div>
      )}
      {toWord && (
        <div className={styles.toWord}>
          <CustomWordForm initial={{ term: title.slice(0, 80), notes: body.slice(0, 300) }} />
        </div>
      )}
    </section>
  );
}

/** Personal notebook: list with search and tags, and the open note. */
export function NotesApp() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    let first = true;
    const load = () =>
      void getNotes().then((n) => {
        if (!alive) return;
        setNotes(n);
        if (first) {
          first = false;
          const wanted = new URLSearchParams(window.location.search).get("open");
          if (wanted && n.some((x) => x.id === wanted)) setOpenId(wanted);
        }
      });
    load();
    window.addEventListener(NOTES_CHANGED, load);
    window.addEventListener(SYNCED, load);
    return () => {
      alive = false;
      window.removeEventListener(NOTES_CHANGED, load);
      window.removeEventListener(SYNCED, load);
    };
  }, []);

  const shown = useMemo(() => searchNotes(notes ?? [], query, tag), [notes, query, tag]);
  const tags = useMemo(() => allTags(notes ?? []), [notes]);
  const open = notes?.find((n) => n.id === openId) ?? null;

  return (
    <div className={styles.layout}>
      <aside className={styles.side}>
        <Button
          variant="primary"
          onClick={async () => {
            const n = await createNote({ title: "", body: "" });
            setNotes((prev) => [n, ...(prev ?? []).filter((x) => x.id !== n.id)]);
            setQuery("");
            setTag(null);
            setOpenId(n.id);
          }}
        >
          New note
        </Button>
        <input className={styles.search} type="search" aria-label="Search notes" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
        {tags.length > 0 && (
          <div className={styles.chips}>
            {tags.map((t) => (
              <button key={t} type="button" className={t === tag ? styles.chipOn : styles.chip} aria-pressed={t === tag} onClick={() => setTag(t === tag ? null : t)}>
                #{t}
              </button>
            ))}
          </div>
        )}
        {notes === null ? (
          <p className={styles.muted}>Loading…</p>
        ) : (
          <ul className={styles.list} aria-label="Notes">
            {shown.map((n) => (
              <li key={n.id}>
                <button type="button" className={n.id === openId ? styles.itemOn : styles.item} onClick={() => setOpenId(n.id)}>
                  <strong>{n.title.trim() || "Untitled"}</strong>
                  <span>{n.body.slice(0, 80) || (n.link ? n.link.label : "Empty note")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {notes !== null && shown.length === 0 && <p className={styles.muted}>{notes.length ? "No notes match." : "No notes yet. Use “Add to notes” on a word, story or exercise, or start one here."}</p>}
      </aside>
      {open ? <Editor key={open.id} note={open} onDeleted={() => setOpenId(null)} /> : <p className={styles.empty}>Choose a note or start a new one.</p>}
    </div>
  );
}
