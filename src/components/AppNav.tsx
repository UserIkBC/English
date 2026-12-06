"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./AppNav.module.css";
import { Icon, type IconName } from "./ui/Icon";
import { AccountLink } from "@/account/AccountLink";

const SECTIONS: { href: string; label: string; short: string; icon: IconName }[] = [
  { href: "/", label: "Today", short: "Today", icon: "home" },
  { href: "/read", label: "Read", short: "Read", icon: "book" },
  { href: "/vocab", label: "Vocabulary", short: "Vocab", icon: "cards" },
  { href: "/legal", label: "Legal English", short: "Legal", icon: "scale" },
  { href: "/exam", label: "Exam", short: "Exam", icon: "check" },
  { href: "/notes", label: "Notes", short: "Notes", icon: "notebook" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

/** Navegación principal: barra lateral en el ordenador, barra inferior en el móvil. */
export function AppNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className={styles.nav} aria-label="Sections">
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
        className={isActive(pathname, "/account") ? `${styles.item} ${styles.account} ${styles.active}` : `${styles.item} ${styles.account}`}
        active={isActive(pathname, "/account")}
      />
    </nav>
  );
}
