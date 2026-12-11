import { describe, expect, it } from "vitest";
import { getTemplate } from "@/content/templates";
import { promptText, textModel } from "@/test/mockModel";
import { makeDrillFeedback } from "./templateDrill";

const template = getTemplate("t-email-master")!;
const reply = {
  level: "C1",
  summary: "Solid, but two gaps are too plain for C2.",
  gaps: [{ block: "Point 1 of the task", slot: "[reason]", verdict: "weak", comment: "Too simple.", better: "it would foster a far stronger sense of team spirit" }],
};

describe("makeDrillFeedback", () => {
  it("sends the task, the template and every gap with what was written, and returns the marking", async () => {
    const { model, prompts } = textModel([JSON.stringify(reply)]);
    const out = await makeDrillFeedback({
      model,
      template,
      task: "Write to Laura about the team away day.",
      gaps: [{ block: "Point 1 of the task", slot: "[reason]", value: "it is fun" }],
      text: "Hi Laura, …",
    });
    expect(out).toEqual(reply);
    const sent = promptText(prompts[0]);
    expect(sent).toContain("team away day");
    expect(sent).toContain("Point 1 of the task · [reason]: it is fun");
    expect(sent).toContain("Hi Laura, …");
  });
});
