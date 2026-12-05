import { describe, expect, it } from "vitest";
import { listeningItemSchema, type ListeningItem } from "./schema/listening";
import { validListening } from "@/test/listeningFixtures";
import { audioUrls, clipHash, planAudio, splitSentences, type AudioManifest } from "./audio";

const item = (over: Record<string, unknown> = {}): ListeningItem =>
  listeningItemSchema.parse({ ...validListening["l-mc-1"], ...over });

describe("audio de Listening", () => {
  it("el hash depende del guion y las voces, no de otra cosa", () => {
    const a = item();
    const b = item({ question: "Otra pregunta" });
    expect(clipHash(a.clips[0])).toBe(clipHash(b.clips[0]));
    expect(clipHash(a.clips[0])).toMatch(/^[0-9a-f]{10}$/);
    const c = item({ clips: [{ segments: [{ speaker: "Woman", voice: "bf_emma", text: "Hello there!" }] }] });
    expect(clipHash(c.clips[0])).not.toBe(clipHash(a.clips[0]));
  });

  it("planAudio: genera lo que falta o cambió y borra lo que sobra", () => {
    const a = item({ id: "a" });
    const b = item({ id: "b" });
    const manifest: AudioManifest = {
      "a#0": { file: `a-0-${clipHash(a.clips[0])}.mp3`, hash: clipHash(a.clips[0]), seconds: 3 },
      "b#0": { file: "b-0-oldhash000.mp3", hash: "oldhash000", seconds: 3 },
      "gone#0": { file: "gone-0-x.mp3", hash: "x", seconds: 1 },
    };
    const p = planAudio([a, b, item({ id: "c" })], manifest);
    expect(p.generate.map((g) => g.key)).toEqual(["b#0", "c#0"]);
    expect(p.generate[1].file).toBe(`c-0-${clipHash(a.clips[0])}.mp3`);
    expect(p.stale.sort()).toEqual(["b#0", "gone#0"]);
  });

  it("audioUrls devuelve la URL de cada grabación lista, o null", () => {
    const a = item({ id: "a" });
    const h = clipHash(a.clips[0]);
    expect(audioUrls(a, { "a#0": { file: `a-0-${h}.mp3`, hash: h, seconds: 2 } })).toEqual([`/audio/listening/a-0-${h}.mp3`]);
    expect(audioUrls(a, { "a#0": { file: "a-0-old.mp3", hash: "old", seconds: 2 } })).toEqual([null]);
    expect(audioUrls(a, {})).toEqual([null]);
  });

  it("divide el texto en frases para que la voz no corte textos largos", () => {
    expect(splitSentences("Hi there. How are you? I'm fine!  Mr. Smith said so.")).toEqual([
      "Hi there.",
      "How are you?",
      "I'm fine!",
      "Mr. Smith said so.",
    ]);
  });
});
