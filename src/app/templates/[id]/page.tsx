import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { TEMPLATE_SECTION_LABEL, TEMPLATE_SET_LABEL } from "@/content/schema/templates";
import { getTemplate, getTemplates } from "@/content/templates";
import { tasksForSection } from "@/server/templateTasks";
import study from "@/study/study.module.css";
import { ModelAnswer } from "@/templates/ModelAnswer";
import { taskText } from "@/templates/taskText";
import { TemplateDrill } from "@/templates/TemplateDrill";
import { TemplateRecall } from "@/templates/TemplateRecall";
import { TemplateScore } from "@/templates/TemplateScore";
import { FilledExample, TemplateText, TemplateView } from "@/templates/TemplateView";
import styles from "@/templates/templates.module.css";
import { BackLink } from "@/vocab/BackLink";

export function generateStaticParams() {
  return getTemplates().map((t) => ({ id: t.id }));
}

export default async function TemplatePage({ params }: PageProps<"/templates/[id]">) {
  const { id } = await params;
  const t = getTemplate(id);
  if (!t) notFound();
  const tasks = tasksForSection(t.section).map((x) => ({ id: x.id, text: taskText(x) }));
  return (
    <main className="page">
      <BackLink href="/templates" label="Templates" />
      <LargeTitle eyebrow={`${TEMPLATE_SECTION_LABEL[t.section]} · ${TEMPLATE_SET_LABEL[t.set]}`} title={t.title} />
      <p className={styles.when}>{t.when}</p>
      {t.set !== "phrases" && (
        <section className={study.card} aria-label="The whole text">
          <h2 className={study.h2}>The whole text</h2>
          <TemplateText template={t} />
        </section>
      )}
      <section className={study.card} aria-label="Template">
        <h2 className={study.h2}>{t.set === "phrases" ? "Phrases" : "Block by block"}</h2>
        <TemplateScore id={t.id} />
        <TemplateView template={t} />
      </section>
      {t.example && (
        <section className={study.card} aria-label="Filled-in example">
          <h2 className={study.h2}>Filled-in example</h2>
          <p className={study.muted}>The same template answering a real task at C2: the fixed wording is the template, the rest is what goes in the gaps.</p>
          <FilledExample template={t} />
        </section>
      )}
      <TemplateRecall template={t} />
      {t.set !== "phrases" && <TemplateDrill template={t} tasks={tasks} />}
      {t.set !== "phrases" && <ModelAnswer templateId={t.id} tasks={tasks} />}
    </main>
  );
}
