import type { ReactNode } from "react";
import styles from "./Tag.module.css";

export type TagTone = "ink" | "held" | "cleared" | "open";

export function Tag({ tone = "ink", className, children }: { tone?: TagTone; className?: string; children: ReactNode }) {
  return (
    <span className={className ? `${styles.tag} ${className}` : styles.tag} data-tone={tone}>
      <i aria-hidden="true" className={styles.mark} />
      {children}
    </span>
  );
}
