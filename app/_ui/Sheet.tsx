import type { HTMLAttributes } from "react";
import styles from "./Sheet.module.css";

export function Sheet({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={className ? `${styles.sheet} ${className}` : styles.sheet} {...rest} />;
}
