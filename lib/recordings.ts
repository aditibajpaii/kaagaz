import type { Sample } from "./samples";
import basantpurStart from "../fixtures/recorded/basantpur-start.json";
import basantpurW1 from "../fixtures/recorded/basantpur-w1.json";
import khajuri3m from "../fixtures/recorded/khajuri-3m.json";
import khajuriStart from "../fixtures/recorded/khajuri-start.json";
import khajuriW1 from "../fixtures/recorded/khajuri-w1.json";
import khajuriW2 from "../fixtures/recorded/khajuri-w2.json";
import rampur3m from "../fixtures/recorded/rampur-3m.json";
import rampurStart from "../fixtures/recorded/rampur-start.json";
import rampurW1 from "../fixtures/recorded/rampur-w1.json";
import rampurW2 from "../fixtures/recorded/rampur-w2.json";

export const RECORDINGS: Record<Sample, unknown> = {
  "rampur-w1": rampurW1,
  "rampur-w2": rampurW2,
  "khajuri-w1": khajuriW1,
  "khajuri-w2": khajuriW2,
  "basantpur-w1": basantpurW1,
  "rampur-start": rampurStart,
  "rampur-3m": rampur3m,
  "khajuri-start": khajuriStart,
  "khajuri-3m": khajuri3m,
  "basantpur-start": basantpurStart,
};
