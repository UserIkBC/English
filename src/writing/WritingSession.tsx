"use client";

import { useEffect, useRef, useState } from "react";
import { useAiScreen } from "@/ai/AiScreenContext";
import { Button } from "@/components/ui/Button";
import { AI_STATE_MESSAGE, useAiStatus } from "@/ai/useAiStatus";
import { emailRecipient, ESSAY_RUBRIC, WRITING_PARTS, type WritingPart, type WritingPrompt } from "@/content/schema/writing";
import { getWritings, saveWriting, setWritingResult } from "./attempts";
import { countWords, type WritingFeedback } from "./feedback";
import { FeedbackView } from "./FeedbackView";
import { requestFeedback } from "./grade";
import styles from "./writing.module.css";

/** A prompt not written before if there is one; otherwise any. */
export function pickPrompt(prompts: WritingPrompt[], done: Set<string>, rng: () => number = Math.random): WritingPrompt {
  const fresh = prompts.filter((p) => !done.has(p.id));
  const pool = fresh.length ? fresh : prompts;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

const currentKey = (part: WritingPart) => `writing-current:${part}`;
const draftKey = (part: WritingPart, id: string) => `writing-draft:${part}:${id}`;
/** The ungraded attempt already saved for this draft, so trying again updates it. */
const attemptKey = (part: WritingPart, id: string) => `writing-attempt:${part}:${id}`;

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}
function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** The prompt to show: the one in progress for this part, else a new one (never `exclude`). Remembers the choice. */
async function choosePrompt(part: WritingPart, prompts: WritingPrompt[], exclude?: string): Promise<WritingPrompt> {
  const done = new Set((await getWritings()).map((w) => w.promptId));
  const saved = exclude ? null : load(currentKey(part));
  let p = prompts.find((x) => x.id === saved) ?? null;
  if (!p) {
    if (exclude) done.add(exclude);
    p = pickPrompt(prompts, done);
  }
  store(currentKey(part), p.id);
  return p;
}

/** The server grades and syncs at most this many characters. */
export const MAX_WRITING_CHARS = 4000;
/** From here the character count is shown. */
const SHOW_CHARS_FROM = 3500;

const clock = (s: number) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, "0")}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

export function PromptView({ prompt }: { prompt: WritingPrompt }) {
  if (prompt.part === 2) {
    return (
      <div className={styles.prompt}>
        <p>{ESSAY_RUBRIC.intro}</p>
        <p className={styles.statement}>{prompt.statement}</p>
        <p>
          Write an <strong>essay</strong> indicating to what extent you agree or disagree with the statement. Give reasons to support your answer.
        </p>
        <p>{ESSAY_RUBRIC.viewsIntro}</p>
        <ul className={styles.views} aria-label="Views">
          {prompt.views.map((v) => (
            <li key={v}>‘{v}’</li>
          ))}
        </ul>
        <p>{ESSAY_RUBRIC.closing[0]}</p>
        <p>{ESSAY_RUBRIC.closing[1]}</p>
        <p>
          Write at least <strong>250</strong> words.
        </p>
      </div>
    );
  }
  return (
    <div className={styles.prompt}>
      <p>{prompt.situation}</p>
      <p>You have received this email from {prompt.inputEmail.from}.</p>
      <div className={styles.email}>
        <p className={styles.emailBody}>{prompt.inputEmail.body}</p>
      </div>
      <p>
        Write an <strong>email</strong> to {emailRecipient(prompt.instruction)}:
      </p>
      <ul className={styles.list}>
        {prompt.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p>
        Write at least <strong>50</strong> words.
      </p>
    </div>
  );
}

/** One writing task: prompt, answer box with word count and optional timer, and AI feedback. */
export function WritingSession({ part, prompts }: { part: WritingPart; prompts: WritingPrompt[] }) {
  const info = WRITING_PARTS[part - 1];
  const ai = useAiStatus();
  const [prompt, setPrompt] = useState<WritingPrompt | null>(null);
  const [text, setText] = useState("");
  const [timer, setTimer] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{ text: string; feedback: WritingFeedback } | null>(null);
  const startedAt = useRef<number | null>(null);
  useAiScreen(prompt ? [`Writing ${info.label}, at least ${info.minWords} words`, `Task: ${JSON.stringify(prompt).slice(0, 1200)}`, `My draft (${countWords(text)} words): ${text.slice(0, 1500)}`].join("\n") : null);

  const show = (p: WritingPrompt) => {
    setPrompt(p);
    setText(load(draftKey(part, p.id)) ?? "");
    setResult(null);
    setMessage(null);
    startedAt.current = null;
  };
  const choose = (exclude?: string) => void choosePrompt(part, prompts, exclude).then(show);

  useEffect(() => {
    let alive = true;
    void choosePrompt(part, prompts).then((p) => {
      if (!alive) return;
      setPrompt(p);
      setText(load(draftKey(part, p.id)) ?? "");
    });
    return () => {
      alive = false;
    };
  }, [part, prompts]);

  useEffect(() => {
    if (!timer) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [timer]);

  if (!prompt) return <p className={styles.muted}>Loading…</p>;

  const words = countWords(text);
  const tooLong = text.length > MAX_WRITING_CHARS;
  const edit = (v: string) => {
    setText(v);
    startedAt.current ??= Date.now();
    store(draftKey(part, prompt.id), v);
  };

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await grade();
    } catch {
      setMessage("Couldn't save your writing on this device. Your draft is still here — try again.");
    } finally {
      setBusy(false);
    }
  };
  const grade = async () => {
    const at = Date.now();
    const uid = await saveWriting(
      { part, promptId: prompt.id, text, words, durationMs: startedAt.current ? at - startedAt.current : 0, result: null, at },
      at,
      load(attemptKey(part, prompt.id)) ?? undefined,
    );
    store(attemptKey(part, prompt.id), uid);
    const r = await requestFeedback(prompt.id, text);
    if (r.ok) {
      await setWritingResult(uid, r.feedback);
      store(draftKey(part, prompt.id), null);
      store(attemptKey(part, prompt.id), null);
      store(currentKey(part), null);
      setResult({ text, feedback: r.feedback });
    } else {
      setMessage(`${r.message} Your writing is saved — get feedback later from Exam › Writing.`);
    }
  };

  if (result) {
    return (
      <>
        <PromptView prompt={prompt} />
        <FeedbackView text={result.text} feedback={result.feedback} part={prompt.part} />
        <Button variant="primary" block onClick={() => choose(prompt.id)}>
          Write another
        </Button>
      </>
    );
  }

  const note = AI_STATE_MESSAGE[ai.state];
  return (
    <>
      <PromptView prompt={prompt} />
      <div className={styles.toolbar}>
        <label className={styles.timerToggle}>
          <input
            type="checkbox"
            checked={timer}
            onChange={(e) => {
              setTimer(e.target.checked);
              setElapsed(0);
            }}
          />
          Timer ({info.minutes} min)
        </label>
        {timer && (
          <span className={elapsed >= info.minutes * 60 ? styles.timeUp : styles.time} aria-live="off">
            {clock(info.minutes * 60 - elapsed)}
          </span>
        )}
        <button type="button" className={styles.link} onClick={() => choose(prompt.id)}>
          Another prompt
        </button>
      </div>
      <label className={styles.answerLabel} htmlFor="writing-answer">
        Your answer
      </label>
      <textarea
        id="writing-answer"
        className={styles.answer}
        value={text}
        onChange={(e) => edit(e.target.value)}
        rows={part === 1 ? 8 : 16}
        spellCheck={false}
        maxLength={MAX_WRITING_CHARS}
        readOnly={busy}
      />
      <p className={styles.count}>
        <span>{words} words</span>
        {words < info.minWords && <span className={styles.warn}>Under the recommended {info.minWords} words.</span>}
        {text.length >= SHOW_CHARS_FROM && (
          <span className={styles.chars}>
            {text.length} / {MAX_WRITING_CHARS} characters
          </span>
        )}
      </p>
      {tooLong && <p className={styles.message}>Too long: cut it to {MAX_WRITING_CHARS} characters to get feedback.</p>}
      {note && <p className={styles.muted}>{note}</p>}
      {message && (
        <p className={styles.message} role="alert">
          {message}
        </p>
      )}
      <Button variant="primary" block disabled={busy || words === 0 || tooLong} onClick={() => void submit()}>
        {busy ? "Getting feedback…" : "Get feedback"}
      </Button>
    </>
  );
}
