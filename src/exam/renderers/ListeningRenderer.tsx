"use client";

import type { ListeningItem } from "@/content/schema/listening";
import type { GradeResult, ReadingResponse } from "../grade";
import { AudioPlayer } from "./AudioPlayer";
import { ChoiceList } from "./ChoiceList";
import { Feedback } from "./Feedback";
import { LETTERS } from "./GappedText";
import { OpenGapText } from "./OpenGapText";
import { Split } from "./Split";
import { shuffledOrder } from "./SlotPicker";
import styles from "./exam.module.css";
import a from "./audio.module.css";

type Props = {
  item: ListeningItem;
  response: ReadingResponse;
  onChange: (r: ReadingResponse) => void;
  result: GradeResult | null;
  maxPlays?: number;
};

function Players({
  item,
  maxPlays,
}: {
  item: ListeningItem;
  maxPlays?: number;
}) {
  const many = item.clips.length > 1;
  return (
    <>
      {item.clips.map((clip, i) => (
        <AudioPlayer
          key={i}
          label={many ? `Hablante ${i + 1}` : "Audio"}
          src={item.audio?.[i] ?? null}
          clip={clip}
          maxPlays={maxPlays}
        />
      ))}
    </>
  );
}

function Transcript({ item }: { item: ListeningItem }) {
  const many = item.clips.length > 1;
  return (
    <details className={a.transcript}>
      <summary>Ver la transcripción</summary>
      {item.clips.map((clip, i) => (
        <div key={i}>
          {many && <p className={a.speaker}>Hablante {i + 1}</p>}
          {clip.segments.map((s, j) => (
            <p key={j}>
              {(many ? clip.segments.length > 1 : true) && (
                <span className={a.speaker}>{s.speaker}</span>
              )}
              {s.text}
            </p>
          ))}
        </div>
      ))}
    </details>
  );
}

/** Botones de letra (A, B, C…) para emparejar; el texto de cada opción va en la lista de arriba.
 *  `order[pos]` es el índice original de la opción que se muestra en la posición `pos`. */
function LetterPicker({
  label,
  options,
  order,
  value,
  onChange,
  correct,
}: {
  label: string;
  options: readonly string[];
  order: number[];
  value: number | null;
  onChange: (i: number) => void;
  correct?: number;
}) {
  const graded = correct !== undefined;
  return (
    <div role="radiogroup" aria-label={label} className={a.letters}>
      {order.map((i, pos) => {
        const o = options[i];
        const cls = [
          styles.segBtn,
          graded && i === correct && styles.segRight,
          graded && i === value && i !== correct && styles.segWrong,
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={`${LETTERS[pos]}: ${o}`}
            disabled={graded}
            className={cls}
            onClick={() => onChange(i)}
          >
            {LETTERS[pos]}
          </button>
        );
      })}
    </div>
  );
}

function OptionList({
  options,
  order,
}: {
  options: readonly string[];
  order: number[];
}) {
  return (
    <ul className={a.optionList}>
      {order.map((i, pos) => (
        <li key={i}>
          <span className={a.optionLetter}>{LETTERS[pos]}</span>
          <span>{options[i]}</span>
        </li>
      ))}
    </ul>
  );
}

export function ListeningRenderer({
  item,
  response,
  onChange,
  result,
  maxPlays,
}: Props) {
  const arr = (Array.isArray(response) ? response : []) as (number | null)[];
  const set = (i: number, v: number) => {
    const next = [...arr];
    next[i] = v;
    onChange(next);
  };
  const pp = result?.perPart;

  const passage = (
    <>
      {item.title && <h2 className={styles.textTitle}>{item.title}</h2>}
      <p className={a.context}>{item.context}</p>
      <Players item={item} maxPlays={maxPlays} />
      {result && <Transcript item={item} />}
    </>
  );

  switch (item.type) {
    case "l-mc-1":
      return (
        <Split
          passage={passage}
          answers={
            <div className={styles.question}>
              <p className={styles.prompt}>{item.question}</p>
              <ChoiceList
                seed={item.id}
                label="Respuesta"
                options={item.options}
                value={response as number | null}
                onChange={onChange}
                correctIndex={result ? item.answer : undefined}
              />
              {pp && (
                <Feedback
                  ok={pp[0]}
                  correct={item.options[item.answer]}
                  explanation={item.explanation}
                />
              )}
            </div>
          }
        />
      );

    case "l-mc-2":
    case "l-mc-5":
      return (
        <Split
          passage={passage}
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
              {pp && (
                <Feedback
                  ok={pp[i]}
                  correct={q.options[q.answer]}
                  explanation={q.explanation}
                />
              )}
            </div>
          ))}
        />
      );

    case "l-sentence":
      return (
        <Split
          passage={passage}
          answers={
            <>
              <p className={styles.prompt}>
                Completa con un máximo de 3 palabras por hueco.
              </p>
              <OpenGapText
                text={item.text.replace(/\n(?!\n)/g, "\n\n")}
                value={response as string[]}
                onChange={onChange}
                disabled={!!result}
              />
              {pp &&
                item.gaps.map((g, i) => (
                  <div key={i} className={styles.question}>
                    <p className={styles.prompt}>Hueco {i + 1}</p>
                    <Feedback
                      ok={pp[i]}
                      correct={g.accepted.join(" / ")}
                      explanation={g.explanation}
                    />
                  </div>
                ))}
            </>
          }
        />
      );

    case "l-match-1": {
      const order = shuffledOrder(item.id, item.options.length);
      const letter = (i: number) => LETTERS[order.indexOf(i)];
      return (
        <Split
          passage={passage}
          answers={
            <>
              <p className={styles.prompt}>{item.question}</p>
              <OptionList options={item.options} order={order} />
              {item.clips.map((_, i) => (
                <div key={i} className={styles.question}>
                  <p className={styles.prompt}>Hablante {i + 1}</p>
                  <LetterPicker
                    label={`Hablante ${i + 1}`}
                    options={item.options}
                    order={order}
                    value={arr[i] ?? null}
                    onChange={(v) => set(i, v)}
                    correct={result ? item.answers[i] : undefined}
                  />
                  {pp && (
                    <Feedback
                      ok={pp[i]}
                      correct={`${letter(item.answers[i])}: ${item.options[item.answers[i]]}`}
                      explanation={item.explanations[i]}
                    />
                  )}
                </div>
              ))}
            </>
          }
        />
      );
    }

    case "l-match-2":
      return (
        <Split
          passage={passage}
          answers={item.tasks.map((task, t) => {
            const order = shuffledOrder(`${item.id}-${t}`, task.options.length);
            const letter = (i: number) => LETTERS[order.indexOf(i)];
            return (
              <div key={t} className={styles.question}>
                <p className={styles.prompt}>
                  Tarea {t + 1}. {task.question}
                </p>
                <OptionList options={task.options} order={order} />
                {item.clips.map((_, s) => {
                  const k = t * 3 + s;
                  return (
                    <div key={s} className={styles.question}>
                      <p className={styles.prompt}>Hablante {s + 1}</p>
                      <LetterPicker
                        label={`Tarea ${t + 1}, hablante ${s + 1}`}
                        options={task.options}
                        order={order}
                        value={arr[k] ?? null}
                        onChange={(v) => set(k, v)}
                        correct={result ? task.answers[s] : undefined}
                      />
                      {pp && (
                        <Feedback
                          ok={pp[k]}
                          correct={`${letter(task.answers[s])}: ${task.options[task.answers[s]]}`}
                          explanation={item.explanations[k]}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        />
      );
  }
}
