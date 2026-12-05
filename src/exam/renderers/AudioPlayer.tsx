"use client";

import { useEffect, useRef, useState } from "react";
import { voiceGender, voiceLang, type ListeningClip } from "@/content/schema/listening";
import { formatClock } from "../mock";
import styles from "./audio.module.css";

type Props = {
  label: string;
  /** MP3 generado; si es null se usa la voz del navegador. */
  src: string | null;
  clip: ListeningClip;
  /** En simulacros, 2 escuchas como en el examen. Sin límite al practicar. */
  maxPlays?: number;
};

/** Elige una voz del navegador del acento pedido; intenta variar entre hablantes. */
function browserVoice(lang: string, gender: "f" | "m", index: number): SpeechSynthesisVoice | undefined {
  const all = typeof speechSynthesis !== "undefined" ? speechSynthesis.getVoices() : [];
  const same = all.filter((v) => v.lang.replace("_", "-").startsWith(lang));
  const pool = same.length ? same : all.filter((v) => v.lang.startsWith("en"));
  const natural = pool.filter((v) => /natural|online|neural|premium|enhanced/i.test(v.name));
  const ranked = natural.length ? natural : pool;
  const female = /female|woman|aria|jenny|sonia|libby|emma|ava|samantha|serena|kate|zira|hazel|susan|joanna|amy|olivia/i;
  const byGender = ranked.filter((v) => (gender === "f" ? female.test(v.name) : !female.test(v.name)));
  const list = byGender.length ? byGender : ranked;
  return list[index % Math.max(list.length, 1)];
}

export function AudioPlayer({ label, src, clip, maxPlays }: Props) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [plays, setPlays] = useState(0);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const tts = !src;
  const exhausted = maxPlays !== undefined && plays >= maxPlays && !playing;

  useEffect(() => {
    return () => {
      if (tts && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    };
  }, [tts]);

  const finished = () => {
    setPlaying(false);
    setPlays((p) => p + 1);
    setTime(0);
  };

  const speak = () => {
    if (typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    const speakers = [...new Set(clip.segments.map((s) => s.speaker))];
    clip.segments.forEach((s, i) => {
      const u = new SpeechSynthesisUtterance(s.text);
      u.lang = voiceLang(s.voice);
      const v = browserVoice(u.lang, voiceGender(s.voice), speakers.indexOf(s.speaker));
      if (v) u.voice = v;
      u.rate = 0.98;
      if (i === clip.segments.length - 1) u.onend = finished;
      speechSynthesis.speak(u);
    });
    setPlaying(true);
  };

  const toggle = () => {
    if (exhausted) return;
    if (tts) {
      if (playing) {
        speechSynthesis.cancel();
        setPlaying(false);
      } else speak();
      return;
    }
    const a = audio.current;
    if (!a) return;
    if (playing) a.pause();
    else void a.play().catch(() => setPlaying(false));
  };

  const pct = duration ? (time / duration) * 100 : 0;
  const status = exhausted
    ? "Ya has escuchado el audio las veces permitidas"
    : maxPlays !== undefined
      ? `Escucha ${Math.min(plays + (playing ? 1 : 0), maxPlays) || 1} de ${maxPlays}`
      : plays > 0
        ? `Escuchado ${plays} ${plays === 1 ? "vez" : "veces"}`
        : "";

  return (
    <div className={styles.player} role="group" aria-label={label}>
      <button
        type="button"
        className={styles.play}
        onClick={toggle}
        disabled={exhausted}
        aria-label={playing ? `Pausar ${label}` : `Escuchar ${label}`}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          {playing ? <path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" /> : <path d="M8 5l11 7-11 7z" fill="currentColor" />}
        </svg>
      </button>
      <div className={styles.body}>
        <div className={styles.top}>
          <span className={styles.label}>{label}</span>
          {!tts && duration > 0 && (
            <span className={styles.time}>
              {formatClock(time * 1000)} / {formatClock(duration * 1000)}
            </span>
          )}
        </div>
        <div className={styles.track} aria-hidden="true">
          <div className={styles.fill} style={{ width: tts ? (playing ? "100%" : "0%") : `${pct}%` }} data-tts={tts || undefined} />
        </div>
        <span className={styles.status}>
          {status}
          {tts && <span className={styles.note}> · voz del navegador mientras se genera el audio</span>}
        </span>
      </div>
      {src && (
        <audio
          ref={audio}
          src={src}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={finished}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        />
      )}
    </div>
  );
}
