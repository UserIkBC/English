"use client";

import { isListening, type ExamItem } from "@/content/schema/exam";
import type { GradeResult, ReadingResponse } from "../grade";
import { ListeningRenderer } from "./ListeningRenderer";
import { ReadingRenderer } from "./ReadingRenderer";

type Props = {
  item: ExamItem;
  response: ReadingResponse;
  onChange: (r: ReadingResponse) => void;
  result: GradeResult | null;
  maxPlays?: number;
};

/** Muestra un ejercicio de Reading o de Listening. */
export function ExamRenderer({ item, maxPlays, ...rest }: Props) {
  return isListening(item) ? <ListeningRenderer item={item} maxPlays={maxPlays} {...rest} /> : <ReadingRenderer item={item} {...rest} />;
}
