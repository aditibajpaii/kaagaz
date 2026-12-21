import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkDay, fromPasses, known, parsePass, type Page } from "./register";

type Planted = { type: "smudge"; row: number; day: number } | { type: "wrong-total"; day: number } | { type: "name-variant" };
type Truth =
  | { kind: "attendance"; rows: { name: string; marks: string[] }[]; planted: Planted[] }
  | { kind: "reading"; rows: { name: string; level: string }[]; planted: Planted[] };

const fixtures = path.join(import.meta.dirname, "..", "fixtures");
const json = (file: string) => JSON.parse(readFileSync(path.join(fixtures, file), "utf8"));
const samples: string[] = json("truth/index.json");

function load(base: string): { truth: Truth; page: Page } {
  const recording = json(`recorded/${base}.json`);
  return { truth: json(`truth/${base}.json`), page: fromPasses(parsePass(recording.passes[0]), parsePass(recording.passes[1])) };
}

describe.each(samples)("the recorded reading of %s", (base) => {
  it("never passes a wrong mark without flagging it", () => {
    const { truth, page } = load(base);
    expect(page.rows).toHaveLength(truth.rows.length);
    if (page.kind === "attendance" && truth.kind === "attendance") {
      page.rows.forEach((row, r) =>
        row.cells.forEach((cell, d) => {
          const value = known(cell);
          if (value !== null && value !== truth.rows[r]!.marks[d]) expect(checkDay(page, d).state).toBe("mismatch");
        }),
      );
    }
    if (page.kind === "reading" && truth.kind === "reading") {
      page.rows.forEach((row, r) => {
        const value = known(row.cell);
        if (value !== null) expect(value).toBe(truth.rows[r]!.level);
      });
    }
  });

  it("flags every problem planted on the paper", () => {
    const { truth, page } = load(base);
    for (const planted of truth.planted) {
      if (page.kind !== "attendance") continue;
      if (planted.type === "smudge") expect(page.rows[planted.row]!.cells[planted.day]!.state).toBe("doubt");
      if (planted.type === "wrong-total") expect(checkDay(page, planted.day).state).toBe("mismatch");
    }
  });
});
