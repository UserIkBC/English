import { createHash } from "node:crypto";
import type { ListeningClip, ListeningItem } from "./schema/listening";

/** content/listening/audio-manifest.json: grabaciones ya generadas, por "<id>#<n.º de grabación>". */
export type AudioManifest = Record<string, { file: string; hash: string; seconds: number }>;

export const AUDIO_DIR = "/audio/listening";

export function clipHash(clip: ListeningClip): string {
  const key = JSON.stringify(clip.segments.map((s) => [s.voice, s.text]));
  return createHash("sha256").update(key).digest("hex").slice(0, 10);
}

export type AudioJob = { key: string; file: string; hash: string; clip: ListeningClip };

/** Qué grabaciones hay que generar (faltan o cambió el guion) y qué entradas del manifiesto sobran. */
export function planAudio(items: Pick<ListeningItem, "id" | "clips">[], manifest: AudioManifest): { generate: AudioJob[]; stale: string[] } {
  const generate: AudioJob[] = [];
  const wanted = new Set<string>();
  for (const it of items) {
    it.clips.forEach((clip, n) => {
      const key = `${it.id}#${n}`;
      const hash = clipHash(clip);
      wanted.add(key);
      if (manifest[key]?.hash !== hash) generate.push({ key, file: `${it.id}-${n}-${hash}.mp3`, hash, clip });
    });
  }
  const stale = Object.keys(manifest).filter((k) => !wanted.has(k) || generate.some((g) => g.key === k));
  return { generate, stale };
}

export function audioUrls(item: Pick<ListeningItem, "id" | "clips">, manifest: AudioManifest): (string | null)[] {
  return item.clips.map((clip, n) => {
    const e = manifest[`${item.id}#${n}`];
    return e && e.hash === clipHash(clip) ? `${AUDIO_DIR}/${e.file}` : null;
  });
}

const ABBREV = /\b(Mr|Mrs|Ms|Dr|Prof|St|vs|etc|e\.g|i\.e)\.$/i;

/** Frases sueltas para generar la voz por partes (Kokoro corta los textos muy largos). */
export function splitSentences(text: string): string[] {
  const parts = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const out: string[] = [];
  for (const p of parts) {
    if (out.length && ABBREV.test(out[out.length - 1])) out[out.length - 1] += ` ${p}`;
    else out.push(p.trim());
  }
  return out;
}
