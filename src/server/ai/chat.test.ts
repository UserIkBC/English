import { simulateReadableStream, type UIMessage } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { chatRequestSchema, firstWords, primeStream, runChat } from "./chat";
import { NoAnswerInTime } from "./model";
import { buildSystemPrompt } from "./systemPrompt";

const user = (text: string, id = "u1"): UIMessage => ({ id, role: "user", parts: [{ type: "text", text }] });

describe("system prompt", () => {
  it("the system prompt focuses on Linguaskill General, answers in Spanish unless addressed in English, and keeps legal English to the Legal section", () => {
    const p = buildSystemPrompt();
    expect(p).toContain("Linguaskill General");
    expect(p).toMatch(/Spanish/);
    expect(p).toMatch(/English/);
    expect(p).toMatch(/legal English only/i);
    expect(p).toContain("never claim an action is done until the app confirms it");
  });

  it("the screen summary is included and cut at 3000 characters", () => {
    expect(buildSystemPrompt("Screen: practice question about put off")).toContain("Screen: practice question about put off");
    const long = buildSystemPrompt("x".repeat(5000));
    expect(long).toContain("x".repeat(3000));
    expect(long).not.toContain("x".repeat(3001));
  });
});

describe("chat request", () => {
  it("chat request over 2000 characters in a user message is refused", () => {
    expect(chatRequestSchema.safeParse({ messages: [user("a".repeat(2000))] }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ messages: [user("a".repeat(2001))] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ messages: [] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ messages: [user("hi")], screen: "s".repeat(3001) }).success).toBe(false);
  });

  it("the kept history always starts with a user message", () => {
    const turns = Array.from({ length: 21 }, (_, i): UIMessage => (i % 2 === 0 ? user(`q${i}`, `u${i}`) : { id: `a${i}`, role: "assistant", parts: [{ type: "text", text: `a${i}` }] }));
    const r = chatRequestSchema.parse({ messages: turns });
    expect(r.messages[0].role).toBe("user");
    expect(r.messages.at(-1)!.id).toBe("u20");
  });

  it("keeps only the last 20 messages", () => {
    const many = Array.from({ length: 30 }, (_, i) => user(`m${i}`, `u${i}`));
    const r = chatRequestSchema.parse({ messages: many });
    expect(r.messages).toHaveLength(20);
    expect(r.messages[0].id).toBe("u10");
  });
});

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

describe("runChat", () => {
  it("runChat streams text from the mock model and exposes tool calls without executing them", async () => {
    let tools: unknown;
    const model = new MockLanguageModelV4({
      doStream: async (options) => {
        tools = options.tools;
        return {
          stream: simulateReadableStream({
            chunks: [
              { type: "text-start", id: "t1" },
              { type: "text-delta", id: "t1", delta: "Vale, " },
              { type: "text-delta", id: "t1", delta: "te lo abro." },
              { type: "text-end", id: "t1" },
              { type: "tool-call", toolCallId: "c1", toolName: "openExamTask", input: JSON.stringify({ skill: "writing", type: "2" }) },
              { type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, usage },
            ],
          }),
        };
      },
    });
    const result = await runChat({ model, messages: [user("Quiero practicar un essay")] });
    expect(await result.text).toBe("Vale, te lo abro.");
    const calls = await result.toolCalls;
    expect(calls).toHaveLength(1);
    expect(calls[0].toolName).toBe("openExamTask");
    expect(calls[0].input).toEqual({ skill: "writing", type: "2" });
    expect(await result.toolResults).toEqual([]);
    expect(JSON.stringify(tools)).toContain("addToDeck");
  });

  it("runChat asks Gemini for low thinking so the first words arrive fast", async () => {
    let reasoning: unknown;
    const model = new MockLanguageModelV4({
      doStream: async (options) => {
        reasoning = options.reasoning;
        return { stream: simulateReadableStream({ chunks: [{ type: "finish", finishReason: { unified: "stop", raw: undefined }, usage }] }) };
      },
    });
    await (await runChat({ model, messages: [user("hola")] })).consumeStream();
    expect(reasoning).toBe("low");
  });

  it("a model that never answers, not even accepting the request, ends in a NoAnswerInTime error", async () => {
    let aborted = false;
    const model = new MockLanguageModelV4({
      doStream: ({ abortSignal }) =>
        new Promise((_, reject) =>
          abortSignal?.addEventListener("abort", () => {
            aborted = true;
            reject(abortSignal.reason);
          }),
        ),
    });
    const started = Date.now();
    const err = await firstWords(async (signal) => (await runChat({ model, messages: [user("hola")], abortSignal: signal })).stream, 50).catch((e) => e);
    expect(err).toBeInstanceOf(NoAnswerInTime);
    expect(Date.now() - started).toBeLessThan(2000);
    expect(aborted).toBe(true);
  });

  it("an answer that starts in time is not cut off afterwards", async () => {
    const model = new MockLanguageModelV4({
      doStream: async () => ({
        stream: simulateReadableStream({
          initialDelayInMs: 0,
          chunkDelayInMs: 40,
          chunks: [
            { type: "text-start", id: "t1" },
            { type: "text-delta", id: "t1", delta: "Hola " },
            { type: "text-delta", id: "t1", delta: "Iker" },
            { type: "text-end", id: "t1" },
            { type: "finish", finishReason: { unified: "stop", raw: undefined }, usage },
          ],
        }),
      }),
    });
    const stream = await firstWords(async (signal) => (await runChat({ model, messages: [user("hola")], abortSignal: signal })).stream, 60);
    let text = "";
    for await (const p of stream as unknown as AsyncIterable<{ type: string; text?: string }>) if (p.type === "text-delta") text += p.text;
    expect(text).toBe("Hola Iker");
  });
});

describe("primeStream", () => {
  const stream = <T,>(items: T[]) =>
    new ReadableStream<T>({
      start(c) {
        for (const i of items) c.enqueue(i);
        c.close();
      },
    });
  const read = async <T,>(s: ReadableStream<T>) => {
    const out: T[] = [];
    for await (const v of s as unknown as AsyncIterable<T>) out.push(v);
    return out;
  };

  it("a quota error before any text is thrown so the fallback model can answer", async () => {
    const quota = Object.assign(new Error("RESOURCE_EXHAUSTED"), { statusCode: 429 });
    await expect(primeStream(stream([{ type: "start" }, { type: "error", error: quota }]))).rejects.toBe(quota);
  });

  it("a stream that starts well comes back whole", async () => {
    const parts = [{ type: "start" }, { type: "start-step" }, { type: "text-delta", text: "Hola" }, { type: "finish" }];
    expect(await read(await primeStream(stream(parts)))).toEqual(parts);
  });
});
