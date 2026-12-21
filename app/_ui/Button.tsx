import { HugeiconsIcon } from "@hugeicons/react";
import { Children, cloneElement, isValidElement, type ComponentProps, type ReactElement, type ReactNode } from "react";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary" | "quiet";

export function buttonClass(variant: Variant = "primary") {
  return `${styles.button} ${styles[variant]}`;
}

function withTrail(children: ReactNode) {
  const list = Children.toArray(children);
  const last = list.at(-1);
  if (list.length < 2 || !isValidElement<{ className?: string }>(last) || last.type !== HugeiconsIcon) return children;
  const cls = last.props.className ? `${last.props.className} ${styles.trail}` : styles.trail;
  return [...list.slice(0, -1), cloneElement(last as ReactElement<{ className?: string }>, { className: cls })];
}

export function Button({
  variant,
  className,
  type = "button",
  children,
  ...rest
}: ComponentProps<"button"> & { variant?: Variant }) {
  const cls = buttonClass(variant);
  return (
    <button type={type} className={className ? `${cls} ${className}` : cls} {...rest}>
      {withTrail(children)}
    </button>
  );
}
