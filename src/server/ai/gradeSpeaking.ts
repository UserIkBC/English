import "server-only";
import { generateText, NoObjectGeneratedError, Output, type LanguageModel } from "ai";
import { SPEAKING_PARTS, type SpeakingItem } from "@/content/schema/speaking";
import { cleanSpeakingFeedback, speakingFeedbackSchema, type SpeakingFeedback } from "@/speaking/feedback";
import { taskText } from "@/speaking/task";

export function speakingSystem(item: SpeakingItem, seconds: number): string {
  const part = SPEAKING_PARTS.find((p) => p.id === item.part)!;
  return [
    "You are an experienced Cambridge English examiner marking Linguaskill General Speaking from a recording.",
    `Part: ${part.label}. ${part.what} Time in the exam: ${part.timing}.`,
    `The recording lasts about ${Math.round(seconds)} seconds.`,
    "First transcribe exactly what the candidate says, in English, including hesitations that matter (um, er) and self-corrections. Never tidy up their grammar in the transcript.",
    "Mark Cambridge's three Linguaskill Speaking criteria from 0 to 5: pronunciation and fluency, language resource (range and accuracy of grammar and vocabulary), and discourse management (coherence, development, relevance and length).",
    "answeredTask: false if the candidate is silent, speaks another language or does not address the task. Then keep the scale low.",
    "Give an overall estimate on the Cambridge English Scale (82-210; 160-179 is B2, 180-199 is C1, 200+ is C2). Be honest: do not inflate or deflate the score.",
    "errors: every quote must be copied exactly from your transcript; never quote words the candidate did not say.",
    "improved: the candidate's answer rewritten at a strong C1 level, keeping their ideas, of a length that fits the time.",
    "Write every comment, explanation, strength and tip in Spanish (Spain). Corrections and the improved answer stay in English.",
    ...(item.part === "warmup" ? ["The warm-up is not marked in the real exam: still give the estimate so the candidate can see their level."] : []),
  ].join("\n");
}

/** Grades one recorded answer (16 kHz mono WAV). Only a malformed answer gets one retry. */
export async function gradeSpeaking(args: {
  model: LanguageModel;
  item: SpeakingItem;
  audio: Uint8Array;
  seconds: number;
  onRetry?: () => Promise<boolean>;
  timeoutMs?: number;
}): Promise<SpeakingFeedback> {
  const { model, item, audio, seconds, onRetry = async () => true, timeoutMs = 90_000 } = args;
  const run = async () => {
    const { output } = await generateText({
      model,
      maxRetries: 0,
      reasoning: "medium",
      abortSignal: AbortSignal.timeout(timeoutMs),
      system: speakingSystem(item, seconds),
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `TASK\n${taskText(item)}\n\nThe candidate's answer is the attached recording.` },
            { type: "file", mediaType: "audio/wav", data: audio },
          ],
        },
      ],
      output: Output.object({ schema: speakingFeedbackSchema }),
    });
    return cleanSpeakingFeedback(output);
  };
  try {
    return await run();
  } catch (e) {
    if (!NoObjectGeneratedError.isInstance(e) || !(await onRetry())) throw e;
    return run();
  }
}
