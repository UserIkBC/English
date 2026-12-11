import { z } from "zod";
import lessons1 from "../../content/grammar/lessons-1.json";
import lessons2 from "../../content/grammar/lessons-2.json";
import { grammarLessonSchema, type GrammarLesson } from "./schema/grammar";

const LESSONS: GrammarLesson[] = z.array(grammarLessonSchema).parse([...lessons1, ...lessons2]);

export function getGrammarLessons(): GrammarLesson[] {
  return LESSONS;
}

export function getGrammarLesson(id: string): GrammarLesson | undefined {
  return LESSONS.find((l) => l.id === id);
}
