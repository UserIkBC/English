// Genera el audio de los ejercicios de Listening con Kokoro (voz neuronal gratuita).
// Lo ejecuta GitHub Actions (.github/workflows/audio.yml); no hace falta instalar nada en el ordenador.
// Solo genera las grabaciones nuevas o cuyo guion cambió, y borra las que sobran.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { listeningItemSchema, type ListeningItem } from "../src/content/schema/listening";
import { planAudio, splitSentences, type AudioManifest } from "../src/content/audio";
import { getPronunciationItems, pronunciationClips } from "../src/content/pronunciation";

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "content", "listening");
const MANIFEST = path.join(CONTENT, "audio-manifest.json");
const OUT = path.join(ROOT, "public", "audio", "listening");

const PAUSE_SENTENCE = 0.25; // s entre frases del mismo hablante
const PAUSE_TURN = 0.6; // s al cambiar de turno
const LEAD = 0.5; // s de silencio al principio y al final

function loadItems(): ListeningItem[] {
  const files = readdirSync(CONTENT).filter((f) => f.endsWith(".json") && f !== "audio-manifest.json");
  return files.flatMap((f) => JSON.parse(readFileSync(path.join(CONTENT, f), "utf8")) as unknown[]).map((x) => listeningItemSchema.parse(x));
}

function wav(samples: Float32Array, rate: number): Buffer {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buf;
}

async function main() {
  // Listening recordings and the pronunciation sentences share the manifest and the folder.
  const items = [...loadItems(), ...getPronunciationItems().map(pronunciationClips)];
  const manifest: AudioManifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
  const { generate, stale } = planAudio(items, manifest);
  console.log(`Grabaciones: ${generate.length} por generar, ${stale.length} sobran`);

  for (const key of stale) {
    const f = manifest[key]?.file;
    if (f && existsSync(path.join(OUT, f))) rmSync(path.join(OUT, f));
    delete manifest[key];
  }

  if (generate.length) {
    // Solo se instala en GitHub Actions; aquí no hay tipos.
    const pkg = "kokoro-js";
    const { KokoroTTS } = await import(pkg);
    const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
    mkdirSync(OUT, { recursive: true });
    const tmp = path.join(ROOT, ".audio-tmp.wav");

    for (const [n, job] of generate.entries()) {
      const chunks: Float32Array[] = [];
      let rate = 24000;
      const silence = (s: number) => chunks.push(new Float32Array(Math.round(s * rate)));
      silence(LEAD);
      for (const [i, seg] of job.clip.segments.entries()) {
        if (i > 0) silence(PAUSE_TURN);
        for (const [j, sentence] of splitSentences(seg.text).entries()) {
          if (j > 0) silence(PAUSE_SENTENCE);
          const out = await tts.generate(sentence, { voice: seg.voice });
          rate = out.sampling_rate;
          chunks.push(out.audio as Float32Array);
        }
      }
      silence(LEAD);
      const total = chunks.reduce((s, c) => s + c.length, 0);
      const all = new Float32Array(total);
      let off = 0;
      for (const c of chunks) {
        all.set(c, off);
        off += c.length;
      }
      writeFileSync(tmp, wav(all, rate));
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "40k", path.join(OUT, job.file)]);
      manifest[job.key] = { file: job.file, hash: job.hash, seconds: Math.round((total / rate) * 10) / 10 };
      console.log(`[${n + 1}/${generate.length}] ${job.file} (${manifest[job.key].seconds} s)`);
      // Guardar a medias: si el trabajo se corta, lo hecho no se pierde.
      writeFileSync(MANIFEST, JSON.stringify(sortKeys(manifest), null, 2) + "\n");
    }
    if (existsSync(tmp)) rmSync(tmp);
  }

  writeFileSync(MANIFEST, JSON.stringify(sortKeys(manifest), null, 2) + "\n");
  console.log("Listo.");
}

function sortKeys(m: AudioManifest): AudioManifest {
  return Object.fromEntries(Object.entries(m).sort(([a], [b]) => a.localeCompare(b)));
}

main().catch((e) => {
  console.log(`::error::Fallo generando audio: ${(e as Error).message}`);
  console.error(e);
  process.exit(1);
});
