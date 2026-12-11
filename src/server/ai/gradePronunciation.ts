import "server-only";
import { generateText, NoObjectGeneratedError, Output, type LanguageModel } from "ai";
import type { PronunciationItem } from "@/content/schema/pronunciation";
import { cleanPronunciationFeedback, pronunciationFeedbackSchema, type PronunciationFeedback } from "@/pronunciation/feedback";

export function pronunciationSystem(item: PronunciationItem): string {
  return [
    "You are a British English pronunciation coach for a Spanish speaker preparing for Linguaskill (target C1).",
    `The learner listened to a model and repeated a sentence. The sound or feature practised is: ${item.focus}.`,
    "Compare the recording with the target sentence. In 'heard', write what the learner actually said, spelling mispronounced words as they sounded (e.g. 'tink' for 'think', 'Espain' for 'Spain').",
    "score: 0-100 for how close and how intelligible the repetition is (100 = clear and natural; 70 = understandable with noticeable accent; below 40 = hard to understand or a different sentence). Judge intelligibility, not a native accent.",
    "sounds: up to 6 words with the clearest problems, giving priority to the practised feature. Explain each problem and how to fix it (tongue, lips, length, stress). Leave it empty if there is nothing important.",
    "If the recording is silent or a different sentence, say so in the comment and give a low score.",
    "Write problem, tip and comment in Spanish (Spain); keep the words in English.",
  ].join("\n");
}

/** Compares one repetition (16 kHz mono WAV) with the target sentence. Only a malformed answer gets one retry. */
export async function gradePronunciation(args: {
  model: LanguageModel;
  item: PronunciationItem;
  audio: Uint8Array;
  onRetry?: () => Promise<boolean>;
  timeoutMs?: number;
}): Promise<PronunciationFeedback> {
  const { model, item, audio, onRetry = async () => true, timeoutMs = 60_000 } = args;
  const run = async () => {
    const { output } = await generateText({
      model,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(timeoutMs),
      system: pronunciationSystem(item),
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `TARGET SENTENCE\n${item.text}\n\nThe learner's repetition is the attached recording.` },
            { type: "file", mediaType: "audio/wav", data: audio },
          ],
        },
      ],
      output: Output.object({ schema: pronunciationFeedbackSchema }),
    });
    return cleanPronunciationFeedback(output);
  };
  try {
    return await run();
  } catch (e) {
    if (!NoObjectGeneratedError.isInstance(e) || !(await onRetry())) throw e;
    return run();
  }
}
