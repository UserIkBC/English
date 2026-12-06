import "server-only";
import { convertToModelMessages, streamText, type LanguageModel, type UIMessage } from "ai";
import { z } from "zod";
import { AI_TOOLS } from "@/ai/tools";
import { buildSystemPrompt, MAX_SCREEN_CHARS } from "./systemPrompt";

export const MAX_CHAT_TEXT = 2000;
export const MAX_HISTORY = 20;

const part = z.looseObject({ type: z.string() });
const message = z.looseObject({ id: z.string().max(100), role: z.enum(["user", "assistant"]), parts: z.array(part).max(50) });

const userTextTooLong = (m: z.infer<typeof message>) =>
  m.role === "user" && m.parts.some((p) => p.type === "text" && typeof p.text === "string" && p.text.length > MAX_CHAT_TEXT);

/** The last `max` messages, starting at a user message (Gemini rejects a history that opens with the model). */
export function historyWindow<T extends { role: string }>(messages: T[], max = MAX_HISTORY): T[] {
  const last = messages.slice(-max);
  const first = last.findIndex((m) => m.role === "user");
  return first < 0 ? last : last.slice(first);
}

/** The body of POST /api/ai/chat. Only the last 20 messages are kept, starting with a user message. */
export const chatRequestSchema = z
  .object({
    messages: z.array(message).min(1).max(400),
    screen: z.string().max(MAX_SCREEN_CHARS).optional(),
  })
  .refine((b) => !b.messages.some(userTextTooLong), { message: "Message too long", path: ["messages"] })
  .transform((b) => ({ ...b, messages: historyWindow(b.messages) as unknown as UIMessage[] }));

/** Streams the assistant's answer. Tools have no execute: tool calls go to the app. */
export async function runChat(args: { model: LanguageModel; messages: UIMessage[]; screen?: string }) {
  return streamText({
    model: args.model,
    maxRetries: 0,
    system: buildSystemPrompt(args.screen),
    messages: await convertToModelMessages(args.messages),
    tools: AI_TOOLS,
  });
}

/**
 * Reads the stream until the first real content. An error before that is thrown
 * (so the fallback model can answer); otherwise the whole stream is returned intact.
 */
export async function primeStream<T extends { type: string }>(stream: ReadableStream<T>): Promise<ReadableStream<T>> {
  const reader = stream.getReader();
  const buffered: T[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.type === "error") {
      void reader.cancel().catch(() => {});
      throw (value as unknown as { error: unknown }).error;
    }
    buffered.push(value);
    if (!["start", "start-step"].includes(value.type)) break;
  }
  return new ReadableStream<T>({
    start(c) {
      for (const v of buffered) c.enqueue(v);
    },
    async pull(c) {
      const { done, value } = await reader.read();
      if (done) c.close();
      else c.enqueue(value);
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
}
