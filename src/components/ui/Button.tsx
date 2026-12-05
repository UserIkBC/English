import styles from "./ui.module.css";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
  block?: boolean;
};

export function Button({ variant = "secondary", block, className, ...rest }: Props) {
  const cls = [styles.button, variant === "primary" && styles.primary, block && styles.block, className]
    .filter(Boolean)
    .join(" ");
  return <button type="button" className={cls} {...rest} />;
}
