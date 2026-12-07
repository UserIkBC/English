import { MockLanguageModelV4 } from "ai/test";

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

/** A mock model that answers each call with the next text (the last one repeats) and records every prompt. */
export function textModel(texts: string[]) {
  const prompts: unknown[] = [];
  const reasoning: unknown[] = [];
  let i = 0;
  const model = new MockLanguageModelV4({
    doGenerate: async (options) => {
      prompts.push(options.prompt);
      reasoning.push(options.reasoning);
      const text = texts[Math.min(i++, texts.length - 1)];
      return { content: [{ type: "text", text }], finishReason: { unified: "stop", raw: undefined }, usage, warnings: [] };
    },
  });
  return { model, prompts, reasoning, calls: () => i };
}

/** All the text the model was given in one call, for assertions. */
export const promptText = (p: unknown) => JSON.stringify(p);
