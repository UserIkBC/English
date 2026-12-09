"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { createNote, type NoteLink } from "./notes";

/** Starts a note linked to this word, story or exercise and opens it in Notes. */
export function AddToNotes({ link }: { link: NoteLink }) {
  const router = useRouter();
  const [error, setError] = useState(false);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <Button
        onClick={async () => {
          try {
            const n = await createNote({ title: link.label, body: "", link });
            router.push(`/notes?open=${n.id}`);
          } catch {
            setError(true);
          }
        }}
      >
        Add to notes
      </Button>
      {error && <span style={{ color: "var(--accent-2)", fontSize: 13 }}>Couldn&apos;t save the note on this device.</span>}
    </span>
  );
}
