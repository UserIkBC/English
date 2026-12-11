"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { newUid } from "@/progress/db";
import { useAiScreenReader, type ScreenNow } from "./AiScreenContext";
import { getPref, setPref } from "@/vocab/prefs";
import { createNote } from "@/notes/notes";
import { AI_CHATS_CHANGED, deleteChat, getChats, groupChats, matchesChat, pinChat, renameChat, saveChat, type AiChat } from "./chats";
import { handleToolCall, type PendingAction } from "./clientTools";
import { ConfirmCard } from "./ConfirmCard";
import { Markdown } from "./Markdown";
import { OPEN_ASSISTANT } from "./explain";
import { QuizCard, type Quiz } from "./QuizCard";
import { AI_TOOLS, CLIENT_FINISHING_TOOLS, type AiToolName } from "./tools";
import { AI_STATE_MESSAGE, aiUsed, useAiStatus, type AiState } from "./useAiStatus";
import styles from "./assistant.module.css";

const MAX_HISTORY = 20;
const MAX_SCREEN = 3000;
const MAX_TEXT = 2000;
/** Synced preference: whether the assistant opens wide. */
export const ASSISTANT_WIDE_KEY = "assistantWide";
const FAILED = "Couldn't get an answer, try again.";

type ToolPart = Extract<UIMessage["parts"][number], { toolCallId: string }>;
const resolved = (p: ToolPart) => p.state === "output-available" || p.state === "output-error";

/** The last 20 messages from a user message on, without tool calls the user has not answered (a pending Confirm). */
export function forServer(messages: UIMessage[]): UIMessage[] {
  const last = messages.slice(-MAX_HISTORY);
  const first = Math.max(0, last.findIndex((m) => m.role === "user"));
  return last.slice(first).map((m) => ({ ...m, parts: m.parts.filter((p) => !isToolUIPart(p) || resolved(p)) }));
}

/**
 * Only a successful getMyProgress hands its result back to the model, and only once per message:
 * after any other tool, a rejected or unknown one, or a second step, the chat waits for the user.
 */
export function shouldContinue({ messages }: { messages: UIMessage[] }): boolean {
  if (!lastAssistantMessageIsCompleteWithToolCalls({ messages })) return false;
  const last = messages.at(-1)!;
  if (last.parts.filter((p) => p.type === "step-start").length > 1) return false;
  return last.parts.every((p) => {
    if (!isToolUIPart(p)) return true;
    const name = getToolName(p);
    return p.state === "output-available" && name in AI_TOOLS && !CLIENT_FINISHING_TOOLS.includes(name as AiToolName);
  });
}

function errorText(e: Error): string {
  try {
    const body = JSON.parse(e.message) as { error?: unknown };
    if (typeof body.error === "string") return body.error;
  } catch {
    if (e.message && e.message.length < 200 && !e.message.startsWith("{")) return e.message;
  }
  return FAILED;
}

const titleOf = (messages: UIMessage[]) => {
  const first = messages.find((m) => m.role === "user")?.parts.find((p) => p.type === "text");
  return (first && "text" in first ? first.text : "New chat").slice(0, 60);
};

function screenText({ path, summary }: ScreenNow): string {
  const head = `Page: ${path}${typeof document === "undefined" ? "" : ` — ${document.title}`}`;
  return [head, summary ?? ""].filter(Boolean).join("\n").slice(0, MAX_SCREEN);
}

function ToolView({ part, pending, onDone }: { part: ToolPart; pending?: PendingAction; onDone: (output: unknown) => void }) {
  const name = getToolName(part as never) as AiToolName;
  const output = (part.state === "output-available" ? part.output : null) as Record<string, unknown> | null;
  if (part.state === "output-error" || output?.error) return <p className={styles.note}>I couldn&apos;t do that.</p>;
  switch (name) {
    case "addToDeck":
    case "removeFromDeck":
      if (output) return <p className={styles.note}>{typeof output.done === "string" ? output.done : "Cancelled."}</p>;
      return pending ? <ConfirmCard action={pending} onDone={onDone} /> : null;
    case "showQuiz":
      return output ? <QuizCard quiz={part.input as Quiz} /> : null;
    case "startPractice":
    case "openExamTask":
      return output ? <p className={styles.note}>Opened {String(output.opened)}.</p> : null;
    case "getMyProgress":
      return <p className={styles.note}>Checked your progress.</p>;
    default:
      return null;
  }
}

function ChatView({
  given,
  initial,
  autoSend,
  state,
  onId,
}: {
  given?: string;
  initial: UIMessage[];
  autoSend?: string;
  state: AiState;
  /** Tells the panel which chat this is, so it can delete it. */
  onId?: (id: string) => void;
}) {
  // A new chat gets its id here, in the browser (the panel only renders this once opened).
  const [chatId] = useState(() => given ?? newUid());
  useEffect(() => {
    onId?.(chatId);
    // Only once per view: the id never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId]);
  const router = useRouter();
  const readScreen = useAiScreenReader();
  const [input, setInput] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState<Record<string, PendingAction>>({});
  const lastSent = useRef("");
  /** Whether the answer to the last message started arriving (then a failure keeps the message). */
  const streamed = useRef(false);
  const saved = useRef(JSON.stringify(initial));
  const autoSent = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const [savedNotes, setSavedNotes] = useState<string[]>([]);
  const saveToNotes = async (m: UIMessage) => {
    const i = chat.messages.findIndex((x) => x.id === m.id);
    const question = chat.messages.slice(0, i).reverse().find((x) => x.role === "user");
    const body = m.parts.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n\n");
    try {
      await createNote({ title: question ? titleOf([question]) : "Assistant answer", body, tags: ["assistant"] });
      setSavedNotes((ids) => [...ids, m.id]);
    } catch {
      setFailure("Couldn't save the note on this device.");
    }
  };

  const [transport] = useState(
    () =>
      new DefaultChatTransport<UIMessage>({
        api: "/api/ai/chat",
        prepareSendMessagesRequest: ({ messages }) => ({ body: { messages: forServer(messages), screen: screenText(readScreen()) } }),
      }),
  );

  const chat = useChat({
    id: chatId,
    messages: initial,
    transport,
    sendAutomaticallyWhen: shouldContinue,
    onToolCall: async ({ toolCall }) => {
      if (toolCall.dynamic) return;
      const r = await handleToolCall(
        { toolName: toolCall.toolName, input: toolCall.input },
        {
          navigate: (path) => router.push(path),
          askConfirm: (a) => setPending((p) => ({ ...p, [toolCall.toolCallId]: a })),
        },
      );
      if ("output" in r) void chat.addToolOutput({ tool: toolCall.toolName, toolCallId: toolCall.toolCallId, output: r.output });
    },
    onError: (e) => {
      setFailure(errorText(e));
      if (!streamed.current) {
        // Nothing came back: take the message out of the chat and put it back in the box.
        chat.setMessages((ms) => (ms.at(-1)?.role === "user" ? ms.slice(0, -1) : ms));
        setInput((v) => v || lastSent.current);
      }
      aiUsed();
    },
    onFinish: () => aiUsed(),
  });

  useEffect(() => {
    if (!autoSend || autoSent.current) return;
    autoSent.current = true;
    lastSent.current = autoSend;
    streamed.current = false;
    void chat.sendMessage({ text: autoSend });
  }, [autoSend, chat]);

  useEffect(() => {
    if (chat.status !== "ready" || !chat.messages.length) return;
    const json = JSON.stringify(chat.messages);
    if (json === saved.current) return;
    saved.current = json;
    saveChat({ id: chatId, title: titleOf(chat.messages), messages: chat.messages }).catch(() => {});
  }, [chat.messages, chat.status, chatId]);

  useEffect(() => {
    if (chat.status === "streaming") streamed.current = true;
  }, [chat.status]);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [chat.messages]);

  const busy = chat.status === "submitted" || chat.status === "streaming";
  const send = () => {
    const text = input.trim();
    if (!text || busy) return;
    lastSent.current = text;
    streamed.current = false;
    setInput("");
    setFailure(null);
    void chat.sendMessage({ text });
  };

  const note = AI_STATE_MESSAGE[state];
  return (
    <>
      <div className={styles.messages}>
        {chat.messages.length === 0 && <p className={styles.muted}>Ask about grammar, vocabulary or the exam. I can also open practice, add words to your deck or quiz you.</p>}
        {chat.messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? styles.user : styles.bot}>
            {m.parts.map((p, i) => {
              if (p.type === "text") return m.role === "user" ? <p key={i}>{p.text}</p> : <Markdown key={i} text={p.text} />;
              if (!isToolUIPart(p)) return null;
              return (
                <ToolView
                  key={p.toolCallId}
                  part={p}
                  pending={pending[p.toolCallId]}
                  onDone={(output) => {
                    void chat.addToolOutput({ tool: getToolName(p), toolCallId: p.toolCallId, output });
                    setPending((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== p.toolCallId)));
                  }}
                />
              );
            })}
            {m.role === "assistant" && !(busy && m.id === chat.messages.at(-1)?.id) && m.parts.some((p) => p.type === "text") &&
              (savedNotes.includes(m.id) ? (
                <p className={styles.note}>Saved to notes</p>
              ) : (
                <button type="button" className={styles.linkMuted} onClick={() => void saveToNotes(m)}>
                  Save to notes
                </button>
              ))}
          </div>
        ))}
        {chat.status === "submitted" && <p className={styles.muted}>Thinking…</p>}
        <div ref={end} />
      </div>
      {failure && (
        <p className={styles.error} role="alert">
          {failure}
        </p>
      )}
      {note && <p className={styles.notice}>{note}</p>}
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <textarea
          aria-label="Message"
          value={input}
          maxLength={MAX_TEXT}
          rows={3}
          disabled={state !== "ready"}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button type="submit" className={styles.send} disabled={state !== "ready" || busy || !input.trim()}>
          Send
        </button>
      </form>
    </>
  );
}

/** The saved conversations, grouped by date, with a search box. */
function History({ chats, currentId, onPick }: { chats: AiChat[]; currentId?: string; onPick: (c: AiChat) => void }) {
  const [query, setQuery] = useState("");
  const groups = groupChats(chats.filter((c) => matchesChat(c, query)));
  return (
    <nav className={styles.history} aria-label="Conversations">
      <input type="search" className={styles.search} aria-label="Search chats" placeholder="Search chats" value={query} onChange={(e) => setQuery(e.target.value)} />
      {chats.length === 0 && <p className={styles.muted}>Your conversations will appear here.</p>}
      {chats.length > 0 && groups.length === 0 && <p className={styles.muted}>No chats match.</p>}
      {groups.map((g) => (
        <section key={g.label} className={styles.group}>
          <h3 className={styles.groupTitle}>{g.label}</h3>
          {g.chats.map((c) => (
            <button
              key={c.id}
              type="button"
              className={c.id === currentId ? styles.chatOn : styles.chat}
              aria-current={c.id === currentId ? "true" : undefined}
              title={c.title}
              onClick={() => onPick(c)}
            >
              {c.title}
            </button>
          ))}
        </section>
      ))}
    </nav>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    </svg>
  );
}

/** The assistant: a floating button and a right-hand panel with saved conversations. */
export function AssistantPanel() {
  const ai = useAiStatus();
  const [open, setOpenState] = useState(false);
  /** Once opened, the panel stays mounted (only hidden), so closing it never drops or resends a chat. */
  const [mounted, setMounted] = useState(false);
  const setOpen = (v: boolean) => {
    if (v) setMounted(true);
    setOpenState(v);
  };
  const [chats, setChats] = useState<AiChat[]>([]);
  /** The open chat; a new one has no id until its view creates it. `n` makes each New chat a fresh view. */
  const [current, setCurrent] = useState<{ id?: string; n: number; messages: UIMessage[]; autoSend?: string }>({ n: 0, messages: [] });
  const [wide, setWideState] = useState(false);
  const setWide = (v: boolean) => {
    setWideState(v);
    void setPref(ASSISTANT_WIDE_KEY, v).catch(() => {});
  };
  /** In the normal size the history replaces the chat until a conversation is picked. */
  const [historyOpen, setHistoryOpen] = useState(false);
  const fresh = (autoSend?: string) => {
    setConfirming(false);
    setNaming(null);
    setHistoryOpen(false);
    setCurrent((c) => ({ n: c.n + 1, messages: [], autoSend }));
  };
  const [confirming, setConfirming] = useState(false);
  const openChat = chats.find((c) => c.id === current.id);
  const saved = openChat !== undefined;
  const [naming, setNaming] = useState<string | null>(null);
  const rename = async () => {
    if (openChat && naming !== null) await renameChat(openChat.id, naming).catch(() => {});
    setNaming(null);
  };
  const remove = async () => {
    if (current.id) await deleteChat(current.id).catch(() => {});
    fresh();
  };

  useEffect(() => {
    let alive = true;
    void getPref<boolean>(ASSISTANT_WIDE_KEY)
      .then((v) => alive && v !== undefined && setWideState(v === true))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const load = () =>
      void getChats()
        .then((l) => alive && setChats(l))
        .catch(() => {});
    load();
    window.addEventListener(AI_CHATS_CHANGED, load);
    return () => {
      alive = false;
      window.removeEventListener(AI_CHATS_CHANGED, load);
    };
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      setMounted(true);
      setOpenState(true);
      const message = (e as CustomEvent<{ message?: string }>).detail?.message;
      if (message) setCurrent((c) => ({ n: c.n + 1, messages: [], autoSend: message }));
    };
    window.addEventListener(OPEN_ASSISTANT, onOpen);
    return () => window.removeEventListener(OPEN_ASSISTANT, onOpen);
  }, []);

  return (
    <>
      <button type="button" className={styles.fab} data-wide={wide ? "true" : undefined} aria-label={open ? "Close assistant" : "Open assistant"} aria-expanded={open} onClick={() => setOpen(!open)}>
        <ChatIcon />
      </button>
      {mounted && (
        <aside className={styles.panel} aria-label="Assistant" data-size={wide ? "wide" : "normal"} hidden={!open}>
          <header className={styles.head}>
            <div>
              <h2 className={styles.title}>Assistant</h2>
              {ai.limit > 0 && (
                <p className={styles.usage}>
                  AI today: {ai.used} / {ai.limit}
                </p>
              )}
            </div>
            {!wide && (
              <button type="button" className={styles.link} aria-expanded={historyOpen} onClick={() => setHistoryOpen(!historyOpen)}>
                History
              </button>
            )}
            <button type="button" className={styles.link} onClick={() => fresh()}>
              New chat
            </button>
            <button type="button" className={styles.size} aria-label={wide ? "Shrink assistant" : "Expand assistant"} aria-pressed={wide} title={wide ? "Shrink" : "Expand"} onClick={() => setWide(!wide)}>
              {wide ? "⇥" : "⇤"}
            </button>
            <button type="button" className={styles.close} aria-label="Close" onClick={() => setOpen(false)}>
              ×
            </button>
          </header>
          {openChat && !confirming && naming === null && (
            <div className={styles.chatBar}>
              <span className={styles.chatName}>{openChat.title}</span>
              <button type="button" className={styles.linkMuted} onClick={() => void pinChat(openChat.id, !openChat.pinned).catch(() => {})}>
                {openChat.pinned ? "Unpin chat" : "Pin chat"}
              </button>
              <button type="button" className={styles.linkMuted} onClick={() => setNaming(openChat.title)}>
                Rename chat
              </button>
              <button type="button" className={styles.linkMuted} onClick={() => setConfirming(true)}>
                Delete chat
              </button>
            </div>
          )}
          {openChat && naming !== null && (
            <form
              className={styles.chatBar}
              onSubmit={(e) => {
                e.preventDefault();
                void rename();
              }}
            >
              <input
                className={styles.search}
                aria-label="Chat name"
                value={naming}
                maxLength={100}
                autoFocus
                onChange={(e) => setNaming(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setNaming(null)}
              />
              <button type="submit" className={styles.link}>
                Save
              </button>
              <button type="button" className={styles.linkMuted} onClick={() => setNaming(null)}>
                Cancel
              </button>
            </form>
          )}
          {saved && confirming && (
            <div className={styles.confirmBar}>
              <span>Delete this chat?</span>
              <button type="button" className={styles.danger} onClick={() => void remove()}>
                Delete
              </button>
              <button type="button" className={styles.link} onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          )}
          <div className={styles.body}>
            {(wide || historyOpen) && (
              <History
                chats={chats}
                currentId={current.id}
                onPick={(c) => {
                  setConfirming(false);
                  setNaming(null);
                  setHistoryOpen(false);
                  setCurrent((x) => ({ id: c.id, n: x.n + 1, messages: c.messages as UIMessage[] }));
                }}
              />
            )}
            <div className={styles.main} hidden={!wide && historyOpen}>
              <ChatView
                key={current.n}
                given={current.id}
                initial={current.messages}
                autoSend={current.autoSend}
                state={ai.state}
                onId={(id) => setCurrent((c) => (c.id === id ? c : { ...c, id }))}
              />
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
