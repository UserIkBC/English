"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TEMPLATE_SECTION_LABEL, type Template } from "@/content/schema/templates";
import styles from "./templates.module.css";
import { TemplateView } from "./TemplateView";

/** A Templates button on practice pages that opens the templates in a side panel, beside the task. Not used in mock exams. */
export function TemplateDrawer({ templates }: { templates: Template[] }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState(templates[0]?.id);
  const current = templates.find((t) => t.id === id) ?? templates[0];
  if (!current) return null;
  return (
    <>
      {!open && (
        <Button variant="primary" className={styles.toggle} aria-expanded={false} onClick={() => setOpen(true)}>
          Templates
        </Button>
      )}
      {open && (
        <aside className={styles.drawer} aria-label="Templates">
          <div className={styles.drawerHead}>
            <h2>Templates</h2>
            <button type="button" className={styles.close} aria-label="Close templates" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <label>
            <span className="sr-only">Template</span>
            <select aria-label="Template" className={styles.select} value={current.id} onChange={(e) => setId(e.target.value)}>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.set === "master" ? "★ " : ""}
                  {TEMPLATE_SECTION_LABEL[t.section].split(" · ").pop()} — {t.title}
                </option>
              ))}
            </select>
          </label>
          <TemplateView template={current} notes={false} />
        </aside>
      )}
    </>
  );
}
