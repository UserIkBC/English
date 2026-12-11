import { google } from "@ai-sdk/google";
import { z } from "zod";
import { getTemplate } from "@/content/templates";
import { makeTemplateAnswer } from "@/server/ai/templateAnswer";
import { aiGuard, requestCalls } from "@/server/ai/guard";
import { aiError, failureKind, withFallback } from "@/server/ai/model";
import { tasksForSection } from "@/server/templateTasks";
import { taskText } from "@/templates/taskText";

const body = z.object({ templateId: z.string().min(1).max(80), taskId: z.string().min(1).max(120) });

/** A model answer to an exam task, written with one of the templates. Each call to Google counts towards the daily limit. */
export async function POST(req: Request) {
  const guard = await aiGuard();
  if (!guard.ok) return guard.response;
  const calls = requestCalls(guard.userId);

  const parsed = body.safeParse(await req.json().catch(() => null));
  const template = parsed.success ? getTemplate(parsed.data.templateId) : undefined;
  const task = template && parsed.success ? tasksForSection(template.section).find((t) => t.id === parsed.data.taskId) : undefined;
  if (!template || !task) {
    await calls.refund();
    return Response.json({ error: "Unknown template or task" }, { status: 400 });
  }
  try {
    const answer = await withFallback((modelId) => makeTemplateAnswer({ model: google(modelId), template, task: taskText(task) }), calls.extra);
    if (!answer) {
      await calls.refund();
      return aiError("failed");
    }
    return Response.json({ answer });
  } catch (e) {
    console.error("ai/template-answer:", e instanceof Error ? e.message : e);
    await calls.refund();
    return aiError(failureKind(e));
  }
}
