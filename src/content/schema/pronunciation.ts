import { z } from "zod";
import { VOICES } from "./listening";

const str = z.string().trim().min(1);

/** A sentence to listen to and repeat, chosen for a sound Spanish speakers find hard. */
export const pronunciationItemSchema = z.object({
  id: z.string().regex(/^p-[a-z0-9-]+$/),
  /** English label of the sound or feature practised. */
  focus: str,
  /** Spanish: how to make the sound. */
  tip: str,
  text: str.max(140),
  voice: z.enum(VOICES),
});
export type PronunciationItem = z.infer<typeof pronunciationItemSchema>;
