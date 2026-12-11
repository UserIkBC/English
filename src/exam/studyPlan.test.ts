import { describe, expect, it } from "vitest";
import type { ExamProgress, TypeStat } from "./progress";
import { daysBetween, FULL_MOCK_HREF, studyPlan, templateDue } from "./studyPlan";

const stat = (id: string, accuracy: number | null): TypeStat => ({ id, name: id, skill: id.startsWith("r-") ? "reading" : "listening", answered: accuracy === null ? 0 : 10, accuracy, href: `/exam/x/${id}` });
const progress = (weakest: TypeStat[] = [], untried: TypeStat[] = []): ExamProgress => ({
  types: [...weakest, ...untried],
  weakest,
  untried,
  history: { reading: [], listening: [], writing: [], speaking: [] },
  latest: { reading: null, listening: null, writing: null, speaking: null },
  overall: null,
});

const base = { progress: progress(), mistakes: 0, due: 0 };

describe("studyPlan", () => {
  it("counts whole days between two dates", () => {
    expect(daysBetween("2026-12-11", "2027-01-10")).toBe(30);
    expect(daysBetween("2026-12-11", "2026-12-11")).toBe(0);
  });

  it("without a date it still gives a plan and asks for the date", () => {
    const p = studyPlan({ ...base, examDate: null, today: "2026-12-11" });
    expect(p.phase).toBe("no-date");
    expect(p.daysLeft).toBeNull();
    expect(p.tasks.length).toBeGreaterThan(0);
  });

  it("puts due words and mistakes first, then the weakest task type", () => {
    const p = studyPlan({ ...base, examDate: "2027-03-01", today: "2026-12-11", due: 12, mistakes: 3, progress: progress([stat("r-mc-5", 55)]) });
    expect(p.phase).toBe("build");
    expect(p.tasks.slice(0, 3).map((t) => t.href)).toEqual(["/vocab/review", "/exam/review", "/exam/x/r-mc-5"]);
    expect(p.tasks[0].label).toContain("12");
  });

  it("tries untried task types when nothing is weak", () => {
    const p = studyPlan({ ...base, examDate: "2027-03-01", today: "2026-12-11", progress: progress([], [stat("l-mc-1", null)]) });
    expect(p.tasks.some((t) => t.href === "/exam/x/l-mc-1")).toBe(true);
  });

  it("covers Writing and Speaking over the week", () => {
    const hrefs = new Set<string>();
    for (let d = 10; d < 17; d++) for (const t of studyPlan({ ...base, examDate: "2027-03-01", today: `2026-12-${d}` }).tasks) hrefs.add(t.href);
    expect([...hrefs].some((h) => h.startsWith("/exam/writing/2"))).toBe(true);
    expect([...hrefs].some((h) => h.startsWith("/exam/writing/1"))).toBe(true);
    expect([...hrefs].some((h) => h.startsWith("/exam/speaking/"))).toBe(true);
  });

  it("in the last week, a full mock every other day; one a week in the month before", () => {
    const final = [0, 1, 2, 3].map((d) => studyPlan({ ...base, examDate: "2027-01-20", today: `2027-01-1${d + 4}` }));
    expect(final.every((p) => p.phase === "final")).toBe(true);
    expect(final.filter((p) => p.tasks.some((t) => t.href === FULL_MOCK_HREF))).toHaveLength(2);
    const month = Array.from({ length: 7 }, (_, d) => studyPlan({ ...base, examDate: "2027-02-10", today: `2027-01-${String(20 + d)}` }));
    expect(month.every((p) => p.phase === "practice")).toBe(true);
    expect(month.filter((p) => p.tasks.some((t) => t.href === FULL_MOCK_HREF))).toHaveLength(1);
  });

  it("the day before is light, exam day has no tasks, and a past date asks for a new one", () => {
    const eve = studyPlan({ ...base, due: 5, examDate: "2027-01-20", today: "2027-01-19" });
    expect(eve.phase).toBe("eve");
    expect(eve.tasks.reduce((n, t) => n + t.minutes, 0)).toBeLessThanOrEqual(30);
    expect(studyPlan({ ...base, examDate: "2027-01-20", today: "2027-01-20" })).toMatchObject({ phase: "exam-day", tasks: [] });
    expect(studyPlan({ ...base, examDate: "2027-01-20", today: "2027-01-25" }).phase).toBe("past");
  });

  it("a normal day takes about an hour or more, never over two", () => {
    for (let d = 10; d < 30; d++) {
      const p = studyPlan({ ...base, due: 20, mistakes: 4, progress: progress([stat("r-mc-5", 50)]), examDate: "2027-01-15", today: `2026-12-${d}` });
      const total = p.tasks.reduce((n, t) => n + t.minutes, 0);
      expect(total).toBeGreaterThanOrEqual(40);
      expect(total).toBeLessThanOrEqual(130);
    }
  });
});

describe("studyPlan with the study tools", () => {
  const study = {
    errorsToFix: 4,
    grammar: [
      { id: "g-a", title: "Lesson A", best: 90 },
      { id: "g-b", title: "Lesson B", best: null },
    ],
  };
  const days = ["2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"];

  it("adds your frequent mistakes after the exercise mistakes", () => {
    const p = studyPlan({ ...base, examDate: "2027-03-01", today: "2026-12-11", mistakes: 2, study });
    const hrefs = p.tasks.map((t) => t.href);
    expect(hrefs.indexOf("/exam/errors")).toBe(hrefs.indexOf("/exam/review") + 1);
    expect(p.tasks.find((t) => t.href === "/exam/errors")!.label).toContain("4");
  });

  it("rotates a short skill builder: the next grammar lesson not mastered, pronunciation and phrases", () => {
    const hrefs = new Set(days.flatMap((today) => studyPlan({ ...base, examDate: "2027-03-01", today, study }).tasks.map((t) => t.href)));
    expect(hrefs).toContain("/grammar/g-b");
    expect(hrefs).not.toContain("/grammar/g-a");
    expect(hrefs).toContain("/exam/pronunciation");
    expect(hrefs).toContain("/exam/phrases");
    expect(hrefs).toContain("/templates");
  });

  it("the day before the exam keeps it light: no new grammar or pronunciation", () => {
    const p = studyPlan({ ...base, examDate: "2026-12-12", today: "2026-12-11", study });
    expect(p.tasks.some((t) => t.href.startsWith("/grammar") || t.href === "/exam/pronunciation")).toBe(false);
  });
});

describe("templates due for review", () => {
  const DAY = 86_400_000;
  const now = Date.UTC(2026, 11, 11, 12);
  const t = (id: string, best: number | null, daysAgo: number | null) => ({ id, title: id, best, last: daysAgo === null ? null : now - daysAgo * DAY });

  it("picks the most overdue master: never memorised first, then by how long past its interval", () => {
    expect(templateDue([t("a", 95, 3), t("b", 70, 3), t("c", null, null)], now)?.id).toBe("c");
    expect(templateDue([t("a", 95, 3), t("b", 70, 3)], now)?.id).toBe("b");
    expect(templateDue([t("a", 95, 8), t("b", 85, 5)], now)?.id).toBe("a");
    expect(templateDue([t("a", 95, 3), t("b", 85, 1), t("c", 50, 0.5)], now)).toBeNull();
  });

  it("adds a task to memorise the due template again", () => {
    const study = { errorsToFix: 0, grammar: [], templates: [t("t-essay-master", 72, 3)] };
    const p = studyPlan({ ...base, examDate: "2027-03-01", today: "2026-12-11", study, now });
    const task = p.tasks.find((x) => x.id === "template-due")!;
    expect(task.href).toBe("/templates/t-essay-master");
    expect(task.detail).toContain("72%");
  });
});
