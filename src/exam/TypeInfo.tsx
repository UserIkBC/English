import { Icon } from "@/components/ui/Icon";

export function TypeInfo({ descripcion, consejo }: { descripcion: string; consejo: string }) {
  return (
    <details
      style={{
        background: "var(--surface)",
        border: "0.5px solid var(--hair)",
        borderRadius: "var(--radius-card)",
        padding: "var(--space-3) var(--space-4)",
        marginBottom: "var(--space-4)",
        fontSize: 14,
      }}
    >
      <summary style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 8, minHeight: 28, color: "var(--accent)" }}>
        <Icon name="info" size={18} />
        Cómo es esta tarea
      </summary>
      <p style={{ margin: "var(--space-3) 0 var(--space-2)", color: "var(--text)" }}>{descripcion}</p>
      <p style={{ margin: 0, color: "var(--text-2)" }}>
        <strong style={{ fontWeight: 500 }}>Consejo:</strong> {consejo}
      </p>
    </details>
  );
}
