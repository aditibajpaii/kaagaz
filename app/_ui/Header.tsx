import { Logo } from "./Logo";
import styles from "./Header.module.css";

export type HeaderStep<K extends string> = { key: K; label: string; enabled: boolean };

export function Header<K extends string>({
  steps,
  current,
  onStep,
}: {
  steps: HeaderStep<K>[];
  current: K;
  onStep: (key: K) => void;
}) {
  return (
    <header className={styles.header}>
      <span className={styles.wordmark}>
        <Logo />
      </span>
      <nav aria-label="Steps" className={styles.nav}>
        <ol>
          {steps.map((step, i) => (
            <li key={step.key}>
              <button
                type="button"
                aria-current={step.key === current ? "step" : undefined}
                disabled={!step.enabled}
                onClick={() => onStep(step.key)}
              >
                <span className={styles.number}>{i + 1}</span>
                {step.label}
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </header>
  );
}
