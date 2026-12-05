import { READING_TYPES, type ReadingItem, type ReadingType } from "./reading";
import { LISTENING_TYPES, type ListeningItem, type ListeningType } from "./listening";

/** Cualquier ejercicio del examen, de Reading o de Listening. */
export type ExamItem = ReadingItem | ListeningItem;
export type ExamType = ReadingType | ListeningType;

export const EXAM_TYPE_IDS = [...READING_TYPES.map((t) => t.id), ...LISTENING_TYPES.map((t) => t.id)] as [ExamType, ...ExamType[]];

export const isListening = (item: ExamItem): item is ListeningItem => item.type.startsWith("l-");
