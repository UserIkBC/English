import Link from "next/link";
import styles from "./ui.module.css";
import { Icon, type IconName } from "./Icon";

function GroupedListRoot({ children }: { children: React.ReactNode }) {
  return <ul className={styles.group}>{children}</ul>;
}

function Row({
  href,
  icon,
  label,
  sub,
  detail,
}: {
  href?: string;
  icon?: IconName;
  label: string;
  sub?: string;
  detail?: string;
}) {
  const inner = (
    <div className={styles.rowInner}>
      {icon && (
        <span className={styles.rowIcon}>
          <Icon name={icon} size={20} />
        </span>
      )}
      <span className={styles.rowText}>
        <span className={styles.rowLabel}>{label}</span>
        {sub && <span className={styles.rowSub}>{sub}</span>}
      </span>
      {detail && <span className={styles.rowDetail}>{detail}</span>}
      {href && (
        <span className={styles.chev}>
          <Icon name="chevron" size={16} />
        </span>
      )}
    </div>
  );
  return <li className={styles.row}>{href ? <Link href={href}>{inner}</Link> : inner}</li>;
}

export const GroupedList = Object.assign(GroupedListRoot, { Row });
