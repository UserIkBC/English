"use client";

import styles from "./exam.module.css";
import type { ReadingItem } from "@/content/schema/reading";
import type { GradeResult, ReadingResponse } from "../grade";
import { ChoiceList } from "./ChoiceList";
import { Feedback } from "./Feedback";
import { GappedText, GapMarker, LETTERS } from "./GappedText";
import { OpenGapText } from "./OpenGapText";
import { SlotPicker, shuffledOrder } from "./SlotPicker";
import { MatchTable } from "./MatchTable";
import { Split } from "./Split";

type Props = {
  item: ReadingItem;
  response: ReadingResponse;
  onChange: (r: ReadingResponse) => void;
  result: GradeResult | null;
};

function Title({ title }: { title?: string }) {
  return title ? <h2 className={styles.textTitle}>{title}</h2> : null;
}

export function ReadingRenderer({ item, response, onChange, result }: Props) {
  const arr = (Array.isArray(response) ? response : []) as (number | null)[];
  const set = (i: number, v: number) => {
    const next = [...arr];
    next[i] = v;
    onChange(next);
  };
  const pp = result?.perPart;

  switch (item.type) {
    case "r-short-mc":
      return (
        <Split
          passage={
            <div className={styles.card}>
              <div className={styles.reading}>
                <p>{item.text}</p>
              </div>
            </div>
          }
          answers={
            <>
              <ChoiceList
                seed={item.id}
                label="Respuesta"
                options={item.options}
                value={response as number | null}
                onChange={onChange}
                correctIndex={result ? item.answer : undefined}
              />
              {pp && <Feedback ok={pp[0]} correct={item.options[item.answer]} explanation={item.explanation} />}
            </>
          }
        />
      );

    case "r-gap-mc-1":
      return (
        <Split
          passage={<GappedText text={item.sentence} renderGap={(n) => <GapMarker n={n} />} />}
          answers={
            <>
              <ChoiceList
                seed={item.id}
                label="Respuesta"
                options={item.options}
                value={response as number | null}
                onChange={onChange}
                correctIndex={result ? item.answer : undefined}
              />
              {pp && <Feedback ok={pp[0]} correct={item.options[item.answer]} explanation={item.explanation} />}
            </>
          }
        />
      );

    case "r-gap-mc-5":
      return (
        <Split
          passage={
            <>
              <Title title={item.title} />
              <GappedText text={item.text} renderGap={(n) => <GapMarker n={n} />} />
            </>
          }
          answers={item.gaps.map((g, i) => (
            <div key={i} className={styles.question}>
              <p className={styles.prompt}>Hueco {i + 1}</p>
              <ChoiceList
                seed={`${item.id}-${i}`}
                label={`Hueco ${i + 1}`}
                options={g.options}
                value={arr[i] ?? null}
                onChange={(v) => set(i, v)}
                correctIndex={result ? g.answer : undefined}
              />
              {pp && <Feedback ok={pp[i]} correct={g.options[g.answer]} explanation={g.explanation} />}
            </div>
          ))}
        />
      );

    case "r-open-gap-5":
      return (
        <Split
          passage={
            <>
              <Title title={item.title} />
              <OpenGapText text={item.text} value={response as string[]} onChange={onChange} disabled={!!result} />
            </>
          }
          answers={
            pp &&
            item.gaps.map((g, i) => (
              <div key={i} className={styles.question}>
                <p className={styles.prompt}>Hueco {i + 1}</p>
                <Feedback ok={pp[i]} correct={g.accepted.join(" / ")} explanation={g.explanation} />
              </div>
            ))
          }
        />
      );

    case "r-mc-5":
    case "r-mc-2":
      return (
        <Split
          passage={
            <>
              <Title title={item.title} />
              <GappedText text={item.text} renderGap={(n) => <GapMarker n={n} />} />
            </>
          }
          answers={item.questions.map((q, i) => (
            <div key={i} className={styles.question}>
              <p className={styles.prompt}>
                {i + 1}. {q.prompt}
              </p>
              <ChoiceList
                seed={`${item.id}-${i}`}
                label={`Pregunta ${i + 1}`}
                options={q.options}
                value={arr[i] ?? null}
                onChange={(v) => set(i, v)}
                correctIndex={result ? q.answer : undefined}
              />
              {pp && <Feedback ok={pp[i]} correct={q.options[q.answer]} explanation={q.explanation} />}
            </div>
          ))}
        />
      );

    case "r-missing-para":
    case "r-missing-sentence": {
      const order = shuffledOrder(item.id, item.options.length);
      return (
        <Split
          passage={
            <>
              <Title title={item.title} />
              <SlotPicker
                seed={item.id}
                text={item.text}
                options={item.options}
                value={arr}
                onChange={onChange}
                disabled={!!result}
              />
            </>
          }
          answers={
            pp &&
            item.answers.map((a, i) => (
              <div key={i} className={styles.question}>
                <p className={styles.prompt}>Hueco {i + 1}</p>
                <Feedback ok={pp[i]} correct={LETTERS[order.indexOf(a)]} explanation={item.explanations[i]} />
              </div>
            ))
          }
        />
      );
    }

    case "r-multi-match":
      return <MatchTable item={item} value={arr} onChange={onChange} perPart={pp} />;
  }
}
