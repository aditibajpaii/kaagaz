export const SAMPLES = [
  "rampur-w1",
  "rampur-w2",
  "khajuri-w1",
  "khajuri-w2",
  "basantpur-w1",
  "rampur-start",
  "rampur-3m",
  "khajuri-start",
  "khajuri-3m",
  "basantpur-start",
] as const;

export type Sample = (typeof SAMPLES)[number];

export function isSample(value: string): value is Sample {
  return (SAMPLES as readonly string[]).includes(value);
}
