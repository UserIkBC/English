"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./AppNav.module.css";
import { Icon, type IconName } from "./ui/Icon";
import { AccountLink } from "@/account/AccountLink";

const SECTIONS: { href: string; label: string; short: string; icon: IconName }[] = [
  { href: "/", label: "Hoy", short: "Hoy", icon: "home" },
  { href: "/leer", label: "Leer", short: "Leer", icon: "book" },
  { href: "/vocab", label: "Vocabulario", short: "Vocab", icon: "cards" },
  { href: "/legal", label: "Legal English", short: "Legal", icon: "scale" },
  { href: "/examen", label: "Examen", short: "Examen", icon: "check" },
  { href: "/notas", label: "Notas", short: "Notas", icon: "notebook" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

/** Navegación principal: barra lateral en el ordenador, barra inferior en el móvil. */
export function AppNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className={styles.nav} aria-label="Secciones">
      <p className={styles.brand}>English</p>
      {SECTIONS.map((s) => {
        const active = isActive(pathname, s.href);
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-label={s.label}
            aria-current={active ? "page" : undefined}
            className={active ? `${styles.item} ${styles.active}` : styles.item}
          >
            <Icon name={s.icon} />
            <span className={styles.long}>{s.label}</span>
            <span className={styles.short} aria-hidden="true">
              {s.short}
            </span>
          </Link>
        );
      })}
      <AccountLink
        className={isActive(pathname, "/cuenta") ? `${styles.item} ${styles.account} ${styles.active}` : `${styles.item} ${styles.account}`}
        active={isActive(pathname, "/cuenta")}
      />
    </nav>
  );
}
