import { describe, expect, it } from "vitest";
import { getWritingPrompts } from "@/content/load";
import { tasksForSection } from "./templateTasks";

describe("tasksForSection", () => {
  it("an email template gets Part 1 tasks, an essay template Part 2 tasks, a Speaking part its own tasks", () => {
    expect(tasksForSection("email").every((t) => t.part === 1)).toBe(true);
    expect(tasksForSection("essay").every((t) => t.part === 2)).toBe(true);
    expect(tasksForSection("summary").every((t) => t.part === "summary")).toBe(true);
    expect(tasksForSection("email").length).toBe(getWritingPrompts(1).length);
  });

  it("the general Speaking templates can be tried on any Speaking task except the warm-up", () => {
    const parts = new Set(tasksForSection("speaking").map((t) => t.part));
    expect(parts).toEqual(new Set(["presentation", "summary", "recommendation", "argument"]));
  });
});
