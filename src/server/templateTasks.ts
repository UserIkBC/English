import "server-only";
import { getSpeakingItems, getWritingPrompts } from "@/content/load";
import type { TemplateSection } from "@/content/schema/templates";
import type { SpeakingItem } from "@/content/schema/speaking";
import type { WritingPrompt } from "@/content/schema/writing";

/** The exam tasks a template can be tried on. */
export function tasksForSection(section: TemplateSection): (WritingPrompt | SpeakingItem)[] {
  if (section === "email") return getWritingPrompts(1);
  if (section === "essay") return getWritingPrompts(2);
  if (section === "speaking") return (["presentation", "summary", "recommendation", "argument"] as const).flatMap((p) => getSpeakingItems(p));
  return getSpeakingItems(section);
}
