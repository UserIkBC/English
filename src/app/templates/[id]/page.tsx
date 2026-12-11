import { notFound } from "next/navigation";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { TEMPLATE_SECTION_LABEL } from "@/content/schema/templates";
import { getTemplate, getTemplates } from "@/content/templates";
import { tasksForSection } from "@/server/templateTasks";
import study from "@/study/study.module.css";
import { ModelAnswer } from "@/templates/ModelAnswer";
import { taskText } from "@/templates/taskText";
import { TemplateRecall } from "@/templates/TemplateRecall";
import { TemplateScore } from "@/templates/TemplateScore";
import { TemplateView } from "@/templates/TemplateView";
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
      <LargeTitle eyebrow={`${TEMPLATE_SECTION_LABEL[t.section]} · ${t.set === "core" ? "Core" : "More"}`} title={t.title} />
      <p className={styles.when}>{t.when}</p>
      <section className={study.card} aria-label="Template">
        <TemplateScore id={t.id} />
        <TemplateView template={t} />
      </section>
      <TemplateRecall template={t} />
      <ModelAnswer templateId={t.id} tasks={tasks} />
    </main>
  );
}
