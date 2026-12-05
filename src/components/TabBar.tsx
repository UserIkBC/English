"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./TabBar.module.css";
import { Icon, type IconName } from "./ui/Icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Hoy", icon: "home" },
  { href: "/leer", label: "Leer", icon: "book" },
  { href: "/vocab", label: "Vocab", icon: "cards" },
  { href: "/examen", label: "Examen", icon: "check" },
  { href: "/notas", label: "Notas", icon: "notebook" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

export function TabBar() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className={styles.bar} aria-label="Secciones">
      {TABS.map((t) => {
        const active = isActive(pathname, t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={active ? `${styles.tab} ${styles.active}` : styles.tab}
            aria-current={active ? "page" : undefined}
          >
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
