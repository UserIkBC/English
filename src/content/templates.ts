import { z } from "zod";
import speaking from "../../content/templates/speaking.json";
import writing from "../../content/templates/writing.json";
import { TEMPLATE_SETS, templateSchema, type Template, type TemplateSection } from "./schema/templates";

const TEMPLATES: Template[] = z.array(templateSchema).parse([...writing, ...speaking]);

export function getTemplates(): Template[] {
  return TEMPLATES;
}

export function getTemplate(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

/** The templates for some sections, in the order of the sections given: the master, then variants, then phrases. */
export function templatesFor(sections: TemplateSection[]): Template[] {
  return sections.flatMap((s) => {
    const list = TEMPLATES.filter((t) => t.section === s);
    return TEMPLATE_SETS.flatMap((set) => list.filter((t) => t.set === set));
  });
}
