"use client";

import Link from "next/link";
import { authClient } from "./client";

/** Enlace a la cuenta: muestra el nombre con la sesión iniciada. */
export function AccountLink({ className, active }: { className?: string; active: boolean }) {
  const { data } = authClient.useSession();
  const name = data?.user.name;
  return (
    <Link href="/cuenta" aria-label="Cuenta" aria-current={active ? "page" : undefined} className={className}>
      <span
        aria-hidden="true"
        style={{
          width: 22,
          height: 22,
          borderRadius: "50%",
          background: name ? "var(--accent)" : "var(--track)",
          color: name ? "var(--on-accent)" : "var(--text-3)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 12,
          flex: "none",
        }}
      >
        {name ? name.slice(0, 1).toUpperCase() : "·"}
      </span>
      <span>{name ?? "Iniciar sesión"}</span>
    </Link>
  );
}
