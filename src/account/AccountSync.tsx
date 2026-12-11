"use client";

import { useEffect, useRef } from "react";
import { ATTEMPT_RECORDED } from "@/progress/attempts";
import { sendToServer, syncAttempts } from "@/progress/sync";
import { MOCK_RECORDED, sendMocksToServer, syncMocks } from "@/progress/mocks";
import { STORY_READ, sendReadsToServer, syncReads } from "@/stories/reads";
import { VOCAB_CHANGED } from "@/vocab/deck";
import { sendVocabToServer, syncVocab } from "@/vocab/sync";
import { WRITING_CHANGED, sendWritingToServer, syncWriting } from "@/writing/attempts";
import { SPEAKING_CHANGED, sendSpeakingToServer, syncSpeaking } from "@/speaking/attempts";
import { REMOVED_CHANGED, sendRemovedToServer, syncRemoved } from "@/progress/removed";
import { AI_CHATS_CHANGED, sendChatsToServer, syncChats } from "@/ai/chats";
import { NOTES_CHANGED, sendNotesToServer, syncNotes } from "@/notes/notes";
import { authClient } from "./client";

export const SYNCED = "english:synced";
const LAST_SYNC = "english:lastSync";

export function lastSync(): number | null {
  const v = typeof localStorage !== "undefined" ? localStorage.getItem(LAST_SYNC) : null;
  return v ? Number(v) : null;
}

/** Con la sesión iniciada, sincroniza al abrir la app, al practicar y al volver a la ventana. */
export function AccountSync() {
  const { data } = authClient.useSession();
  const userId = data?.user.id;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!userId) return;
    let running = false;
    const run = async () => {
      if (running || !navigator.onLine) return;
      running = true;
      // Deletions first, so a deleted result is never uploaded again.
      await syncRemoved(sendRemovedToServer);
      const r = await syncAttempts(sendToServer);
      await syncMocks(sendMocksToServer);
      await syncReads(sendReadsToServer);
      await syncVocab(sendVocabToServer);
      await syncWriting(sendWritingToServer);
      await syncChats(sendChatsToServer);
      await syncNotes(sendNotesToServer);
      await syncSpeaking(sendSpeakingToServer);
      running = false;
      if (r.ok) {
        localStorage.setItem(LAST_SYNC, String(Date.now()));
        window.dispatchEvent(new CustomEvent(SYNCED, { detail: r }));
      }
    };
    const soon = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(run, 1500);
    };
    run();
    window.addEventListener(ATTEMPT_RECORDED, soon);
    window.addEventListener(MOCK_RECORDED, soon);
    window.addEventListener(STORY_READ, soon);
    window.addEventListener(VOCAB_CHANGED, soon);
    window.addEventListener(WRITING_CHANGED, soon);
    window.addEventListener(AI_CHATS_CHANGED, soon);
    window.addEventListener(NOTES_CHANGED, soon);
    window.addEventListener(SPEAKING_CHANGED, soon);
    window.addEventListener(REMOVED_CHANGED, soon);
    window.addEventListener("online", run);
    window.addEventListener("focus", soon);
    return () => {
      window.removeEventListener(ATTEMPT_RECORDED, soon);
      window.removeEventListener(MOCK_RECORDED, soon);
      window.removeEventListener(STORY_READ, soon);
      window.removeEventListener(VOCAB_CHANGED, soon);
      window.removeEventListener(WRITING_CHANGED, soon);
      window.removeEventListener(AI_CHATS_CHANGED, soon);
      window.removeEventListener(NOTES_CHANGED, soon);
      window.removeEventListener(SPEAKING_CHANGED, soon);
      window.removeEventListener(REMOVED_CHANGED, soon);
      window.removeEventListener("online", run);
      window.removeEventListener("focus", soon);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [userId]);

  return null;
}
