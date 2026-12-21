import styles from "./Stamp.module.css";

export function Stamp({ tone, children }: { tone: "held" | "cleared"; children: string }) {
  return (
    <span role="status" className={styles.slot}>
      <span key={children} className={`${styles.stamp} ${styles[tone]}`}>
        {children}
      </span>
    </span>
  );
}
