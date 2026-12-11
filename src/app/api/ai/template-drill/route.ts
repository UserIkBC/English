import { google } from "@ai-sdk/google";
import { z } from "zod";
import { getTemplate } from "@/content/templates";
import { aiGuard, requestCalls } from "@/server/ai/guard";
import { aiError, failureKind, withFallback } from "@/server/ai/model";
import { makeDrillFeedback } from "@/server/ai/templateDrill";
import { tasksForSection } from "@/server/templateTasks";
import { assembleDrill, drillGaps } from "@/templates/drill";
import { taskText } from "@/templates/taskText";

const body = z.object({
  templateId: z.string().min(1).max(80),
  taskId: z.string().min(1).max(120),
  values: z.record(z.string().max(40), z.string().max(800)),
});

/** Marks what the learner wrote in a template's gaps for an exam task. One call to Google, counted towards the daily limit. */
export async function POST(req: Request) {
  const guard = await aiGuard();
  if (!guard.ok) return guard.response;
  const calls = requestCalls(guard.userId);

  const parsed = body.safeParse(await req.json().catch(() => null));
  const template = parsed.success ? getTemplate(parsed.data.templateId) : undefined;
  const task = template && parsed.success ? tasksForSection(template.section).find((t) => t.id === parsed.data.taskId) : undefined;
  if (!template || !task || !parsed.success || template.set === "phrases") {
    await calls.refund();
    return Response.json({ error: "Unknown template or task" }, { status: 400 });
  }
  const values = parsed.data.values;
  const gaps = drillGaps(template).map((g) => ({ block: g.block, slot: g.slot, value: values[g.key] ?? "" }));
  if (!gaps.some((g) => g.value.trim())) {
    await calls.refund();
    return Response.json({ error: "Fill in at least one gap first." }, { status: 400 });
  }
  try {
    const feedback = await withFallback(
      (modelId) => makeDrillFeedback({ model: google(modelId), template, task: taskText(task), gaps, text: assembleDrill(template, values) }),
      calls.extra,
    );
    return Response.json({ feedback });
  } catch (e) {
    console.error("ai/template-drill:", e instanceof Error ? e.message : e);
    await calls.refund();
    return aiError(failureKind(e));
  }
}
