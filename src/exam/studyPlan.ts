import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { READING_TYPES } from "@/content/schema/reading";
import { LISTENING_TYPES } from "@/content/schema/listening";
import type { ExamProgress } from "./progress";

export const EXAM_DATE_KEY = "examDate";
export const FULL_MOCK_HREF = "/exam/full";

export type PlanTask = { id: string; label: string; detail: string; href: string; minutes: number };
export type PlanPhase = "no-date" | "build" | "practice" | "final" | "eve" | "exam-day" | "past";
export type StudyPlan = { phase: PlanPhase; daysLeft: number | null; headline: string; tasks: PlanTask[] };

/** What the study tools add to the plan: mistakes from marked work and grammar lessons with your best score. */
export type TemplateMemory = { id: string; title: string; best: number | null; last: number | null };
export type StudyTools = { errorsToFix: number; grammar: { id: string; title: string; best: number | null }[]; templates?: TemplateMemory[] };

const DAY_MS = 86_400_000;
/** Days until a memorised template is due again, from its best memory score. */
const reviewDays = (best: number) => (best < 60 ? 1 : best < 80 ? 2 : best < 90 ? 4 : 7);

/** The master template most overdue for memorising again (never memorised counts as most overdue), or null. */
export function templateDue(templates: TemplateMemory[], now: number): TemplateMemory | null {
  let pick: TemplateMemory | null = null;
  let most = -1;
  for (const t of templates) {
    const overdue = t.best === null || t.last === null ? Infinity : now - (t.last + reviewDays(t.best) * DAY_MS);
    if (overdue >= 0 && overdue > most) {
      most = overdue;
      pick = t;
    }
  }
  return pick;
}
/** A grammar lesson counts as mastered from this best score. */
export const GRAMMAR_MASTERED = 80;

const DAY = 86_400_000;
const toDay = (iso: string) => Math.floor(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY);

/** Whole days from one YYYY-MM-DD date to another. */
export const daysBetween = (from: string, to: string) => toDay(to) - toDay(from);

export const isIsoDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toDay(s));

const HEADLINES: Record<PlanPhase, string> = {
  "no-date": "Set your exam date and the plan will adapt to the time you have left.",
  build: "Building phase: steady practice of every task type, with extra time on your weak points.",
  practice: "Exam practice phase: a full mock exam each week, and your weak points every day.",
  final: "Final week: a full mock every other day, and short, focused review in between.",
  eve: "The day before: keep it light. Review, rest and sleep well.",
  "exam-day": "Exam day. Good luck — you've prepared for this!",
  past: "Your exam date has passed. Set the next one to get a new plan.",
};

const ALL_TYPES = [
  ...READING_TYPES.map((t) => ({ name: t.name, href: `/exam/reading/${t.id}`, skill: "Reading" })),
  ...LISTENING_TYPES.map((t) => ({ name: t.name, href: `/exam/listening/${t.id}`, skill: "Listening" })),
];

/**
 * Today's tasks: words due and mistakes first, then the weakest (or an untried) task type, then a part
 * that rotates through Writing, Speaking and the other Reading/Listening types, and full mocks as the exam nears.
 */
export function studyPlan(input: {
  examDate: string | null;
  today: string;
  progress: ExamProgress;
  mistakes: number;
  due: number;
  study?: StudyTools;
  now?: number;
}): StudyPlan {
  const { examDate, today, progress, mistakes, due, study, now = Date.now() } = input;
  const daysLeft = examDate ? daysBetween(today, examDate) : null;
  const phase: PlanPhase =
    daysLeft === null ? "no-date" : daysLeft < 0 ? "past" : daysLeft === 0 ? "exam-day" : daysLeft === 1 ? "eve" : daysLeft <= 7 ? "final" : daysLeft <= 28 ? "practice" : "build";
  const plan = (tasks: PlanTask[]): StudyPlan => ({ phase, daysLeft, headline: HEADLINES[phase], tasks });
  if (phase === "exam-day") return plan([]);

  const words = (cap: number): PlanTask | null =>
    due > 0 ? { id: "words", label: `Review ${Math.min(due, cap)} words`, detail: "Your vocabulary deck: the words due today", href: "/vocab/review", minutes: 10 } : null;

  if (phase === "eve") {
    return plan(
      [
        words(20),
        { id: "notes", label: "Read through your notes", detail: "Useful phrases, linkers and your own reminders", href: "/notes", minutes: 15 },
      ].filter((t): t is PlanTask => t !== null),
    );
  }

  const day = toDay(today);
  const tasks: PlanTask[] = [];
  const w = words(40);
  if (w) tasks.push(w);
  if (mistakes > 0) {
    tasks.push({ id: "mistakes", label: `Fix your mistakes (${mistakes})`, detail: "Exercises you got wrong, until you get them right twice in a row", href: "/exam/review", minutes: 15 });
  }

  if (study && study.errorsToFix > 0) {
    tasks.push({ id: "errors", label: `Fix your frequent mistakes (${Math.min(study.errorsToFix, 10)})`, detail: "Mistakes from your marked writings and recordings, with your own sentences", href: "/exam/errors", minutes: 10 });
  }

  const memory = study?.templates ? templateDue(study.templates, now) : null;
  if (memory) {
    tasks.push({
      id: "template-due",
      label: `Template · ${memory.title}`,
      detail: memory.best === null ? "You haven't memorised it yet: do the memory exercise" : `Due for review (your best: ${memory.best}%): do the memory exercise again`,
      href: `/templates/${memory.id}`,
      minutes: 10,
    });
  }

  const focusPool = progress.weakest.length ? progress.weakest : progress.untried;
  if (focusPool.length) {
    const t = focusPool[day % focusPool.length];
    const weak = progress.weakest.length > 0;
    tasks.push({
      id: "focus",
      label: `${t.skill === "reading" ? "Reading" : "Listening"} · ${t.name}`,
      detail: weak ? `Your weak point (${t.accuracy}% correct): two or three exercises` : "You haven't tried this task type yet",
      href: t.href,
      minutes: 20,
    });
  }

  const mockToday = (phase === "final" && daysLeft! % 2 === 0) || (phase === "practice" && day % 7 === 0);
  if (mockToday) {
    tasks.push({ id: "mock", label: "Full mock exam", detail: "Reading, Listening, Writing and Speaking in exam conditions, with a final score", href: FULL_MOCK_HREF, minutes: 85 });
    return plan(tasks);
  }

  const speaking = SPEAKING_PARTS[Math.floor(day / 4) % SPEAKING_PARTS.length];
  const other = ALL_TYPES[Math.floor(day / 4) % ALL_TYPES.length];
  const rotation: PlanTask[] = [
    { id: "essay", label: "Writing · Essay", detail: "One essay in 45 minutes, then read the AI feedback", href: "/exam/writing/2", minutes: 45 },
    { id: "speaking", label: `Speaking · ${speaking.label}`, detail: "Record two tasks and read the feedback", href: `/exam/speaking/${speaking.id}`, minutes: 20 },
    { id: "email", label: "Writing · Email", detail: "One email in 15 minutes, then read the AI feedback", href: "/exam/writing/1", minutes: 20 },
    { id: "type", label: `${other.skill} · ${other.name}`, detail: "Keep every task type fresh", href: other.href, minutes: 20 },
  ];
  tasks.push(rotation[day % rotation.length]);

  // A short skill builder, rotating: the next grammar lesson not mastered, pronunciation, useful phrases.
  const lesson = study?.grammar.find((g) => g.best === null || g.best < GRAMMAR_MASTERED);
  const builders: PlanTask[] = [
    ...(lesson ? [{ id: "grammar", label: `Grammar · ${lesson.title}`, detail: "Read the lesson and do the exercises", href: `/grammar/${lesson.id}`, minutes: 15 }] : []),
    { id: "pronunciation", label: "Pronunciation · one sound", detail: "Listen, repeat and fix the sounds the AI points out", href: "/exam/pronunciation", minutes: 10 },
    { id: "templates", label: "Templates · learn one by heart", detail: "Memorise a Writing or Speaking template, then use it in your next task", href: "/templates", minutes: 10 },
    { id: "phrases", label: "Useful exam phrases", detail: "Learn a few phrases for the email, the essay or Speaking", href: "/exam/phrases", minutes: 10 },
  ];
  if (study) tasks.push(builders[day % builders.length]);
  if (tasks.reduce((n, t) => n + t.minutes, 0) < 45) {
    const extra = rotation[(day + 1) % rotation.length];
    if (!tasks.some((t) => t.href === extra.href)) tasks.push(extra);
  }
  return plan(tasks);
}
