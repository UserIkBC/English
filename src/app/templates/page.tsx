import Link from "next/link";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { TEMPLATE_SECTION_LABEL, type TemplateSection } from "@/content/schema/templates";
import { templatesFor } from "@/content/templates";
import study from "@/study/study.module.css";
import { TemplateScore } from "@/templates/TemplateScore";
import styles from "@/templates/templates.module.css";
import { BackLink } from "@/vocab/BackLink";

export const metadata = { title: "Templates" };

const GROUPS: { title: string; sections: TemplateSection[] }[] = [
  { title: "Writing", sections: ["email", "essay"] },
  { title: "Speaking", sections: ["warmup", "presentation", "summary", "recommendation", "argument", "speaking"] },
];

function Section({ section }: { section: TemplateSection }) {
  const list = templatesFor([section]);
  const master = list.find((t) => t.set === "master");
  const variants = list.filter((t) => t.set === "variant");
  const phrases = list.filter((t) => t.set === "phrases");
  return (
    <section className={study.card} aria-label={TEMPLATE_SECTION_LABEL[section]}>
      <h3 className={study.h2}>{TEMPLATE_SECTION_LABEL[section]}</h3>
      {master && (
        <Link href={`/templates/${master.id}`} className={styles.start}>
          <strong>Start here · {master.title}</strong> <TemplateScore id={master.id} />
          <span className={study.muted} style={{ display: "block", marginTop: 4 }}>
            {master.when}
          </span>
        </Link>
      )}
      {variants.length > 0 && (
        <>
          <p className={study.kicker}>Variants for particular tasks</p>
          <ul className={styles.links}>
            {variants.map((t) => (
              <li key={t.id}>
                <Link href={`/templates/${t.id}`}>{t.title}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {phrases.map((t) => (
        <p key={t.id} style={{ margin: "4px 0 0" }}>
          <Link className={study.link} href={`/templates/${t.id}`}>
            {t.title} ›
          </Link>
        </p>
      ))}
    </section>
  );
}

export default function TemplatesPage() {
  return (
    <main className="page">
      <BackLink href="/exam" label="Exam" />
      <LargeTitle
        eyebrow="Writing and Speaking"
        title="Templates"
        subtitle="One master template for each exam task: a complete C2 text where you only fill the gaps in [brackets]. Learn it by heart with Memorise, switch to a variant when the task calls for one, and take extra phrases from the phrase banks."
      />
      {GROUPS.map((g) => (
        <div key={g.title}>
          <h2 className={study.h2} style={{ margin: "24px 0 12px" }}>
            {g.title}
          </h2>
          {g.sections.map((s) => (
            <Section key={s} section={s} />
          ))}
        </div>
      ))}
    </main>
  );
}
