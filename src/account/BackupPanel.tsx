"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import { exportBackup, importBackup } from "@/progress/backup";
import styles from "./account.module.css";

/** Download everything saved on this computer to a file, or restore it from one. */
export function BackupPanel() {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  const download = async () => {
    const data = await exportBackup();
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `english-backup-${new Date(data.exportedAt).toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Backup downloaded.");
  };

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    let json: unknown;
    try {
      json = JSON.parse(await file.text());
    } catch {
      setMessage("That file is not a backup of this app.");
      return;
    }
    const r = await importBackup(json);
    setMessage(r.ok ? `Backup restored: ${r.added} ${r.added === 1 ? "item" : "items"} added or updated.` : "That file is not a backup of this app.");
  };

  return (
    <section className={styles.card} aria-labelledby="backup" style={{ marginTop: 24 }}>
      <h2 id="backup">Back up your data</h2>
      <p className={styles.muted}>
        Save a copy of everything (progress, words, writing, notes and assistant chats) to a file. Restoring merges it with what is
        here: nothing is deleted.
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button onClick={download}>Download backup</Button>
        <Button onClick={() => input.current?.click()}>Restore from a file</Button>
        <input ref={input} type="file" accept="application/json,.json" hidden aria-label="Backup file" onChange={restore} />
      </div>
      {message && (
        <p role="status" className={styles.muted}>
          {message}
        </p>
      )}
    </section>
  );
}
