import styles from "./Logo.module.css";

export function Logo() {
  return (
    <span className={styles.logo} role="img" aria-label="kaagaz">
      <svg className={styles.mark} viewBox="0 0 20 24" aria-hidden="true">
        <path d="M0 0H13L20 7V24H0Z" />
        <path className={styles.fold} d="M13 0V7H20Z" />
        <path className={styles.rules} d="M3.5 12H16.5M3.5 16.5H16.5M3.5 21H16.5" />
        <rect className={styles.cell} x="10.5" y="13.25" width="5" height="2.5" />
      </svg>
      <span className={styles.word} aria-hidden="true">
        kaagaz
      </span>
    </span>
  );
}
