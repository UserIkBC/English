import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { TEMPLATE_SECTION_LABEL, TEMPLATE_SECTIONS, type TemplateSet } from "@/content/schema/templates";
import { getTemplates } from "@/content/templates";
import study from "@/study/study.module.css";
import { TemplateScore } from "@/templates/TemplateScore";
import { BackLink } from "@/vocab/BackLink";

export const metadata = { title: "Templates" };

const SET_INFO: Record<TemplateSet, { title: string; sub: string }> = {
  core: { title: "Core templates", sub: "Few and solid: learn these first. They work for almost any task." },
  more: { title: "More templates", sub: "One for each type of task, to mix with the core ones and take ideas from." },
};

export default function TemplatesPage() {
  const all = getTemplates();
  return (
    <main className="page">
      <BackLink href="/exam" label="Exam" />
      <LargeTitle
        eyebrow="Writing and Speaking"
        title="Templates"
        subtitle="Ready-made structures with C2 phrases. Learn them by heart, change the words in [brackets] and adapt them to each task. You can also open them beside any Writing or Speaking practice task."
      />
      {(["core", "more"] as const).map((set) => (
        <section key={set} aria-label={SET_INFO[set].title}>
          <h2 className={study.h2}>{SET_INFO[set].title}</h2>
          <p className={study.muted}>{SET_INFO[set].sub}</p>
          {TEMPLATE_SECTIONS.map((section) => {
            const list = all.filter((t) => t.set === set && t.section === section);
            if (!list.length) return null;
            return (
              <div key={section} style={{ marginBottom: 16 }}>
                <p className={study.kicker}>{TEMPLATE_SECTION_LABEL[section]}</p>
                <ul className={study.grid}>
                  {list.map((t) => (
                    <li key={t.id}>
                      <Link href={`/templates/${t.id}`}>
                        <h3>{t.title}</h3>
                        <p className={study.muted}>{t.when}</p>
                      </Link>
                      <TemplateScore id={t.id} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      ))}
    </main>
  );
}
