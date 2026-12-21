import { z } from "zod";
import { closeNames } from "./names";

export const LEVELS = ["Beginner", "Letter", "Word", "Paragraph", "Story"] as const;
export type Level = (typeof LEVELS)[number];
export type Mark = "P" | "A";
export type Doubt = "unsure" | "disagree" | "row";

export type Cell<T> =
  | { state: "read"; value: T }
  | { state: "doubt"; reason: Doubt; guesses: (T | null)[] }
  | { state: "fixed"; value: T };

export type AttendancePage = {
  kind: "attendance";
  centre: string;
  dates: string[];
  rows: { name: string; cells: Cell<Mark>[] }[];
  written: (number | null)[];
  accepted: boolean[];
};

export type ReadingPage = {
  kind: "reading";
  centre: string;
  date: string;
  rows: { name: string; cell: Cell<Level> }[];
};

export type Page = AttendancePage | ReadingPage;

export type DayCheck =
  | { state: "match"; total: number }
  | { state: "mismatch"; counted: number; written: number }
  | { state: "accepted"; counted: number; written: number }
  | { state: "open"; counted: number; written: number | null };

const markSchema = z.enum(["P", "A", "?"]);
const levelSchema = z.enum([...LEVELS, "?"]);

const attendanceSchema = z.object({
  kind: z.literal("attendance"),
  centre: z.string().min(1),
  dates: z.array(z.iso.date()).min(1).max(7),
  rows: z.array(z.object({ name: z.string(), marks: z.array(markSchema) })),
  totals: z.array(z.number().int().nonnegative().nullable()),
});

const readingSchema = z.object({
  kind: z.literal("reading"),
  centre: z.string().min(1),
  date: z.iso.date(),
  rows: z.array(z.object({ name: z.string(), level: levelSchema })),
});

export const passSchema = z.discriminatedUnion("kind", [attendanceSchema, readingSchema]);
export type Pass = z.infer<typeof passSchema>;

export class ReadError extends Error {}

export function parsePass(raw: unknown): Pass {
  const result = passSchema.safeParse(raw);
  if (!result.success) throw new ReadError("The model's answer did not match the page format");
  return result.data;
}

function merge<T extends string>(first: T | "?" | undefined, second: T | "?" | undefined, aligned: boolean): Cell<T> {
  const a = first === "?" || first === undefined ? null : first;
  const b = second === "?" || second === undefined ? null : second;
  if (aligned && a !== null && a === b) return { state: "read", value: a };
  const reason: Doubt = !aligned ? "row" : a === null || b === null ? "unsure" : "disagree";
  return { state: "doubt", reason, guesses: [a, b] };
}

function pairRows<R extends { name: string }>(first: R[], second: R[]): { name: string; a?: R; b?: R; aligned: boolean }[] {
  return Array.from({ length: Math.max(first.length, second.length) }, (_, r) => {
    const a = first[r];
    const b = second[r];
    const aligned = a !== undefined && b !== undefined && closeNames(a.name, b.name);
    return { name: (a ?? b)!.name, a, b, aligned };
  });
}

export function fromPasses(first: Pass, second: Pass): Page {
  if (first.kind === "attendance") {
    const other = second.kind === "attendance" ? second : null;
    return {
      kind: "attendance",
      centre: first.centre,
      dates: first.dates,
      rows: pairRows(first.rows, other?.rows ?? []).map(({ name, a, b, aligned }) => ({
        name,
        cells: first.dates.map((_, d) => merge<Mark>(a?.marks[d], b?.marks[d], aligned)),
      })),
      written: first.dates.map((_, d) => {
        const a = first.totals[d] ?? null;
        return a !== null && a === (other?.totals[d] ?? null) ? a : null;
      }),
      accepted: first.dates.map(() => false),
    };
  }
  const other = second.kind === "reading" ? second : null;
  return {
    kind: "reading",
    centre: first.centre,
    date: first.date,
    rows: pairRows(first.rows, other?.rows ?? []).map(({ name, a, b, aligned }) => ({
      name,
      cell: merge<Level>(a?.level, b?.level, aligned),
    })),
  };
}

export function known<T>(cell: Cell<T>): T | null {
  return cell.state === "doubt" ? null : cell.value;
}

export function checkDay(page: AttendancePage, day: number): DayCheck {
  const cells = page.rows.map((row) => row.cells[day]);
  const counted = cells.filter((cell) => cell && known(cell) === "P").length;
  const written = page.written[day] ?? null;
  if (written === null || cells.some((cell) => cell?.state === "doubt")) return { state: "open", counted, written };
  if (counted === written) return { state: "match", total: counted };
  return page.accepted[day] ? { state: "accepted", counted, written } : { state: "mismatch", counted, written };
}

export function openFlags(page: Page): number {
  if (page.kind === "reading") return page.rows.filter((row) => row.cell.state === "doubt").length;
  const doubts = page.rows.reduce((sum, row) => sum + row.cells.filter((cell) => cell.state === "doubt").length, 0);
  const mismatches = page.dates.filter((_, d) => checkDay(page, d).state === "mismatch").length;
  return doubts + mismatches;
}

export function fixMark(page: AttendancePage, row: number, day: number, value: Mark): AttendancePage {
  return {
    ...page,
    rows: page.rows.map((r, i) =>
      i === row ? { ...r, cells: r.cells.map((cell, d) => (d === day ? { state: "fixed", value } : cell)) } : r,
    ),
  };
}

export function fixLevel(page: ReadingPage, row: number, value: Level): ReadingPage {
  return { ...page, rows: page.rows.map((r, i) => (i === row ? { ...r, cell: { state: "fixed", value } } : r)) };
}

export function acceptDay(page: AttendancePage, day: number): AttendancePage {
  return { ...page, accepted: page.accepted.map((value, d) => (d === day ? true : value)) };
}
