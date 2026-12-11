import { describe, expect, it } from "vitest";
import { getTemplate } from "@/content/templates";
import { promptText, textModel } from "@/test/mockModel";
import { ANSWER_LENGTH, makeTemplateAnswer } from "./templateAnswer";

const template = getTemplate("t-email-semiformal")!;
const task = "Write an email to Laura about the team away day.";

describe("makeTemplateAnswer", () => {
  it("sends the template with its slots and the task, and returns the model answer", async () => {
    const { model, prompts } = textModel([JSON.stringify({ answer: "Hi Laura,\n\nThanks for getting in touch…" })]);
    const out = await makeTemplateAnswer({ model, template, task });
    expect(out).toBe("Hi Laura,\n\nThanks for getting in touch…");
    const sent = promptText(prompts[0]);
    expect(sent).toContain("not least because [reason]");
    expect(sent).toContain("team away day");
    expect(sent).toContain(ANSWER_LENGTH.email);
  });

  it("an empty answer comes back as an empty string", async () => {
    const { model } = textModel([JSON.stringify({ answer: "   " })]);
    expect(await makeTemplateAnswer({ model, template, task })).toBe("");
  });
});
