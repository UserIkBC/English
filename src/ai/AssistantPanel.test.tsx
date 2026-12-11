import "fake-indexeddb/auto";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/progress/db";
import { getDeck } from "@/vocab/deck";
import { AiScreenProvider, useAiScreen } from "./AiScreenContext";
import { AssistantPanel, forServer } from "./AssistantPanel";
import { getChats, saveChat } from "./chats";
import { getNotes } from "@/notes/notes";
import { getPref } from "@/vocab/prefs";
import { openAssistant } from "./explain";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/vocab" }));

type Chunk = Record<string, unknown>;
const sse = (chunks: Chunk[]) =>
  new Response([...chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`), "data: [DONE]\n\n"].join(""), {
    headers: { "Content-Type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" },
  });
const textReply = (text: string): Chunk[] => [
  { type: "start" },
  { type: "start-step" },
  { type: "text-start", id: "t" },
  { type: "text-delta", id: "t", delta: text },
  { type: "text-end", id: "t" },
  { type: "finish-step" },
  { type: "finish" },
];
const toolReply = (toolName: string, input: unknown): Chunk[] => [
  { type: "start" },
  { type: "start-step" },
  { type: "tool-input-available", toolCallId: `call-${toolName}`, toolName, input },
  { type: "finish-step" },
  { type: "finish" },
];

type Status = { signedIn: boolean; configured: boolean; used: number; limit: number };
function mockFetch(replies: (() => Response)[], status: Status = { signedIn: true, configured: true, used: 3, limit: 50 }) {
  const chat: { messages: { role: string; parts: { type: string; text?: string }[] }[]; screen?: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes("/api/ai/status")) return Response.json(status);
      chat.push(JSON.parse(String(init?.body)));
      return (replies[chat.length - 1] ?? replies.at(-1)!)();
    }),
  );
  return chat;
}

function Screen({ summary }: { summary: string }) {
  useAiScreen(summary);
  return null;
}
const setup = (summary = "Practice: put off") =>
  render(
    <AiScreenProvider>
      <Screen summary={summary} />
      <AssistantPanel />
    </AiScreenProvider>,
  );

async function openAndSend(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.click(screen.getByRole("button", { name: "Open assistant" }));
  const box = await screen.findByLabelText("Message");
  await waitFor(() => expect(box).toBeEnabled());
  await user.type(box, text);
  await user.click(screen.getByRole("button", { name: "Send" }));
}

beforeEach(() => {
  push.mockReset();
  Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

describe("forServer", () => {
  it("sends at most 20 messages, starting with a user message", () => {
    const msgs = Array.from({ length: 21 }, (_, i) => ({ id: `m${i}`, role: i % 2 === 0 ? "user" : "assistant", parts: [{ type: "text", text: `t${i}` }] })) as Parameters<typeof forServer>[0];
    const out = forServer(msgs);
    expect(out.length).toBeLessThanOrEqual(20);
    expect(out[0].role).toBe("user");
    expect(out.at(-1)!.id).toBe("m20");
  });
});

describe("AssistantPanel", () => {
  it("floating button opens a right-side panel with chat list and New chat", async () => {
    mockFetch([() => sse(textReply("Hola"))]);
    const user = userEvent.setup();
    setup();
    expect(screen.queryByRole("complementary", { name: "Assistant" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    const panel = screen.getByRole("complementary", { name: "Assistant" });
    expect(within(panel).getByRole("button", { name: "New chat" })).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "History" }));
    expect(within(panel).getByRole("navigation", { name: "Conversations" })).toBeInTheDocument();
  });

  it("panel shows AI today: N / limit", async () => {
    mockFetch([() => sse(textReply("Hola"))]);
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    expect(await screen.findByText("AI today: 3 / 50")).toBeInTheDocument();
  });

  it("the assistant's reply is formatted, while the user's own message shows as typed", async () => {
    mockFetch([() => sse(textReply("Usa **either** aquí."))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "¿Y **esto**?");
    const bold = await screen.findByText("either");
    expect(bold.tagName).toBe("STRONG");
    expect(screen.getByText("¿Y **esto**?")).toBeInTheDocument();
  });

  it("sends the screen summary with each message", async () => {
    const chat = mockFetch([() => sse(textReply("Claro."))]);
    const user = userEvent.setup();
    setup("Practice: put off");
    await openAndSend(user, "¿Qué significa?");
    expect(await screen.findByText("Claro.")).toBeInTheDocument();
    expect(chat[0].screen).toContain("Practice: put off");
    expect(chat[0].screen).toContain("/vocab");
    expect(chat[0].messages.at(-1)!.parts[0].text).toBe("¿Qué significa?");
  });

  it("add to deck shows a Confirm card; Confirm adds and shows the local message without calling the model again", async () => {
    const chat = mockFetch([() => sse(toolReply("addToDeck", { terms: [{ term: "albeit", translation: "aunque" }, { term: "zzz novelword", translation: "palabra nueva" }] }))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "Añade albeit");
    expect(await screen.findByText("albeit")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /zzz novelword.*Not in the bank — add as my word/ })).toBeChecked();
    expect(await getDeck()).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(await screen.findByText("Added 2 words.")).toBeInTheDocument();
    expect((await getDeck()).map((c) => c.itemId)).toContain("v-lnk-albeit");
    await new Promise((r) => setTimeout(r, 50));
    expect(chat).toHaveLength(1);
  });

  it("startPractice navigates and does not call the model again", async () => {
    const chat = mockFetch([() => sse(toolReply("startPractice", { filters: { categories: ["idiom"] } }))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "Quiero practicar idioms");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/vocab/practice?category=idiom"));
    await new Promise((r) => setTimeout(r, 50));
    expect(chat).toHaveLength(1);
  });

  it("getMyProgress lets the model continue with the summary", async () => {
    const chat = mockFetch([() => sse(toolReply("getMyProgress", {})), () => sse(textReply("Repasa los phrasal verbs."))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "¿Qué fallo más?");
    expect(await screen.findByText("Repasa los phrasal verbs.")).toBeInTheDocument();
    expect(chat).toHaveLength(2);
    expect(JSON.stringify(chat[1].messages)).toContain("No vocabulary mistakes recorded yet.");
  });

  it("a tool call the server rejected shows I couldn't do that and does not call the model again", async () => {
    const inputError = (toolName: string): Chunk[] => [
      { type: "start" },
      { type: "start-step" },
      { type: "tool-input-error", toolCallId: `bad-${toolName}`, toolName, input: {}, errorText: "Invalid input" },
      { type: "finish-step" },
      { type: "finish" },
    ];
    const chat = mockFetch([() => sse(inputError("addToDeck"))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "Add these 100 words");
    expect(await screen.findByText("I couldn't do that.")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(chat).toHaveLength(1);

    vi.unstubAllGlobals();
    const unknown = mockFetch([() => sse(inputError("deleteEverything"))]);
    await user.click(screen.getByRole("button", { name: "New chat" }));
    await user.type(screen.getByLabelText("Message"), "Borra todo");
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("I couldn't do that.")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(unknown).toHaveLength(1);
  });

  it("a model that keeps calling getMyProgress gets one automatic follow-up per message", async () => {
    const chat = mockFetch([() => sse(toolReply("getMyProgress", {}))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "¿Qué fallo más?");
    await waitFor(() => expect(chat.length).toBeGreaterThanOrEqual(2));
    await new Promise((r) => setTimeout(r, 100));
    expect(chat).toHaveLength(2);
  });

  it("a 429 shows the limit message and keeps the typed text", async () => {
    mockFetch([() => Response.json({ error: "Daily AI limit reached — try again tomorrow.", kind: "limit" }, { status: 429 })]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "Hola, una duda");
    expect(await screen.findByRole("alert")).toHaveTextContent("Daily AI limit reached — try again tomorrow.");
    expect(screen.getByLabelText("Message")).toHaveValue("Hola, una duda");
  });

  it("signed out shows Sign in to use AI; unconfigured shows AI not configured", async () => {
    mockFetch([() => sse(textReply("x"))], { signedIn: false, configured: true, used: 0, limit: 50 });
    const user = userEvent.setup();
    const first = setup();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    expect(await screen.findByText("Sign in to use AI.")).toBeInTheDocument();
    expect(screen.getByLabelText("Message")).toBeDisabled();
    first.unmount();
    vi.unstubAllGlobals();

    mockFetch([() => sse(textReply("x"))], { signedIn: true, configured: false, used: 0, limit: 50 });
    setup();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    expect(await screen.findByText("AI not configured.")).toBeInTheDocument();
  });

  it("conversations are saved with saveChat and listed newest first", async () => {
    mockFetch([() => sse(textReply("Primera respuesta.")), () => sse(textReply("Segunda respuesta."))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "First question");
    await screen.findByText("Primera respuesta.");
    await waitFor(async () => expect((await getChats()).map((c) => c.title)).toEqual(["First question"]));
    await user.click(screen.getByRole("button", { name: "New chat" }));
    const box = screen.getByLabelText("Message");
    await user.type(box, "Second question");
    await user.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText("Segunda respuesta.");
    await waitFor(async () => expect((await getChats()).map((c) => c.title)).toEqual(["Second question", "First question"]));
    await user.click(screen.getByRole("button", { name: "History" }));
    const list = screen.getByRole("navigation", { name: "Conversations" });
    await waitFor(() => expect(within(list).getAllByRole("button").map((b) => b.textContent)).toEqual(["Second question", "First question"]));
  });

  it("the open chat can be deleted after confirming: it leaves the list and the account, and a new chat starts", async () => {
    mockFetch([() => sse(textReply("Primera respuesta.")), () => sse(textReply("Otra respuesta."))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "First question");
    await screen.findByText("Primera respuesta.");
    await user.click(screen.getByRole("button", { name: "History" }));
    const list = screen.getByRole("navigation", { name: "Conversations" });
    await within(list).findByRole("button", { name: "First question" });
    await user.click(screen.getByRole("button", { name: "Delete chat" }));
    expect(screen.getByText("Delete this chat?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(async () => expect(await getChats()).toEqual([]));
    expect(screen.queryByText("Primera respuesta.")).toBeNull();
    await user.click(screen.getByRole("button", { name: "History" }));
    expect(within(screen.getByRole("navigation", { name: "Conversations" })).queryByRole("button", { name: "First question" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "History" }));
    // The deleted chat is not saved again by the next message: a new chat is.
    await user.type(screen.getByLabelText("Message"), "Second question");
    await user.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText("Otra respuesta.");
    await waitFor(async () => expect((await getChats()).map((c) => c.title)).toEqual(["Second question"]));
  });

  it("Cancel keeps the chat, and Delete chat only shows for a saved chat", async () => {
    mockFetch([() => sse(textReply("Primera respuesta."))]);
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    expect(screen.queryByRole("button", { name: "Delete chat" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Close" }));
    await openAndSend(user, "First question");
    await screen.findByText("Primera respuesta.");
    await user.click(await screen.findByRole("button", { name: "Delete chat" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Delete this chat?")).toBeNull();
    expect(screen.getByText("Primera respuesta.")).toBeInTheDocument();
    expect((await getChats()).map((c) => c.title)).toEqual(["First question"]);
  });

  it("closing and reopening the panel keeps the conversation and does not send it again", async () => {
    const chat = mockFetch([() => sse(textReply("Porque…")), () => sse(textReply("Segunda."))]);
    const user = userEvent.setup();
    setup();
    await act(async () => openAssistant("Explícame este fallo"));
    expect(await screen.findByText("Porque…")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("complementary", { name: "Assistant" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    expect(screen.getByText("Porque…")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Message"), "¿Y otro ejemplo?");
    await user.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText("Segunda.");
    expect(chat).toHaveLength(2);
    expect(chat[1].messages.map((m) => m.parts.find((p) => p.type === "text")?.text)).toEqual(["Explícame este fallo", "Porque…", "¿Y otro ejemplo?"]);
    await waitFor(async () => expect((await getChats())[0].messages).toHaveLength(4));
  });

  it("openAssistant opens the panel and sends the message", async () => {
    const chat = mockFetch([() => sse(textReply("Porque…"))]);
    setup();
    await act(async () => openAssistant("Explícame este fallo"));
    expect(screen.getByRole("complementary", { name: "Assistant" })).toBeInTheDocument();
    expect(await screen.findByText("Porque…")).toBeInTheDocument();
    expect(chat[0].messages.at(-1)!.parts[0].text).toBe("Explícame este fallo");
  });
});

describe("a bigger panel and an organised history", () => {
  const say = (text: string) => [{ id: "u", role: "user", parts: [{ type: "text", text }] }];
  const DAY = 24 * 60 * 60 * 1000;

  it("Expand widens the panel, shows the history beside the chat, and is remembered in the account", async () => {
    mockFetch([() => sse(textReply("Hola"))]);
    const user = userEvent.setup();
    const { unmount } = setup();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    const panel = screen.getByRole("complementary", { name: "Assistant" });
    expect(panel).toHaveAttribute("data-size", "normal");
    await user.click(within(panel).getByRole("button", { name: "Expand assistant" }));
    expect(panel).toHaveAttribute("data-size", "wide");
    expect(within(panel).getByRole("navigation", { name: "Conversations" })).toBeVisible();
    expect(within(panel).queryByRole("button", { name: "History" })).toBeNull();
    await waitFor(async () => expect(await getPref("assistantWide")).toBe(true));
    unmount();
    setup();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    const again = screen.getByRole("complementary", { name: "Assistant" });
    await waitFor(() => expect(again).toHaveAttribute("data-size", "wide"));
    await user.click(within(again).getByRole("button", { name: "Shrink assistant" }));
    expect(again).toHaveAttribute("data-size", "normal");
  });

  it("the history is grouped by date and can be searched; picking a chat opens it and closes the list", async () => {
    mockFetch([() => sse(textReply("Hola"))]);
    await saveChat({ id: "a", title: "Inversion after never", messages: say("Never have I seen…") });
    await saveChat({ id: "b", title: "Phrasal verbs", messages: say("¿Qué significa put off?") }, Date.now() - 30 * DAY);
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Open assistant" }));
    await user.click(screen.getByRole("button", { name: "History" }));
    const list = screen.getByRole("navigation", { name: "Conversations" });
    await within(list).findByRole("button", { name: "Phrasal verbs" });
    expect(within(list).getAllByRole("heading").map((h) => h.textContent)).toEqual(["Today", "Earlier"]);
    await user.type(within(list).getByRole("searchbox", { name: "Search chats" }), "significa");
    expect(within(list).queryByRole("button", { name: "Inversion after never" })).toBeNull();
    await user.click(within(list).getByRole("button", { name: "Phrasal verbs" }));
    expect(screen.getByText("¿Qué significa put off?")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Conversations" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "History" }));
    await user.type(screen.getByRole("searchbox", { name: "Search chats" }), "zzz");
    expect(screen.getByText("No chats match.")).toBeInTheDocument();
  });
});

describe("pin, rename and save to notes", () => {
  it("the open chat can be pinned and renamed; it shows under Pinned with its new name", async () => {
    mockFetch([() => sse(textReply("Respuesta."))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "What is a cleft sentence?");
    await screen.findByText("Respuesta.");
    await user.click(await screen.findByRole("button", { name: "Pin chat" }));
    await user.click(screen.getByRole("button", { name: "Rename chat" }));
    const name = screen.getByRole("textbox", { name: "Chat name" });
    await user.clear(name);
    await user.type(name, "Cleft sentences{Enter}");
    await waitFor(async () => expect((await getChats())[0]).toMatchObject({ title: "Cleft sentences", pinned: true }));
    await user.click(screen.getByRole("button", { name: "History" }));
    const list = screen.getByRole("navigation", { name: "Conversations" });
    expect(within(list).getAllByRole("heading").map((h) => h.textContent)).toEqual(["Pinned"]);
    expect(within(list).getByRole("button", { name: "Cleft sentences" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "History" }));
    await user.click(screen.getByRole("button", { name: "Unpin chat" }));
    await waitFor(async () => expect((await getChats())[0].pinned).toBe(false));
  });

  it("an answer can be saved to your notes", async () => {
    mockFetch([() => sse(textReply("A cleft sentence splits one idea into two clauses."))]);
    const user = userEvent.setup();
    setup();
    await openAndSend(user, "What is a cleft sentence?");
    await screen.findByText("A cleft sentence splits one idea into two clauses.");
    await user.click(screen.getByRole("button", { name: "Save to notes" }));
    expect(await screen.findByText("Saved to notes")).toBeInTheDocument();
    const [note] = await getNotes();
    expect(note).toMatchObject({ title: "What is a cleft sentence?", body: "A cleft sentence splits one idea into two clauses.", tags: ["assistant"] });
  });
});
