import { describe, expect, it } from "vitest";
import { ReadError, acceptDay, checkDay, fixMark, fromPasses, openFlags, parsePass, type AttendancePage, type Pass } from "./register";

const NAMES = ["Asha K", "Ravi M", "Sonu P"];

const pass = (marks: string[][], totals: (number | null)[]): Pass =>
  parsePass({
    kind: "attendance",
    centre: "Rampur",
    dates: ["2026-11-02", "2026-11-03"],
    rows: marks.map((row, i) => ({ name: NAMES[i]!, marks: row })),
    totals,
  });

const attendance = (first: Pass, second: Pass) => fromPasses(first, second) as AttendancePage;

describe("reading a page twice", () => {
  it("trusts a mark only when both readings agree on it", () => {
    const page = attendance(pass([["P", "A"], ["P", "P"]], [2, 1]), pass([["P", "A"], ["A", "P"]], [2, 1]));
    expect(page.rows[0]!.cells).toEqual([
      { state: "read", value: "P" },
      { state: "read", value: "A" },
    ]);
    expect(page.rows[1]!.cells[0]).toEqual({ state: "doubt", reason: "disagree", guesses: ["P", "A"] });
  });

  it("flags a mark that either reading could not make out", () => {
    const page = attendance(pass([["?", "P"]], [1, 1]), pass([["P", "P"]], [1, 1]));
    expect(page.rows[0]!.cells[0]).toEqual({ state: "doubt", reason: "unsure", guesses: [null, "P"] });
  });

  it("flags a child that one reading missed instead of dropping the child or shifting the rows", () => {
    const first = pass([["P", "P"], ["A", "A"], ["P", "A"]], [2, 1]);
    const second = parsePass({ ...first, rows: [first.rows[0], first.rows[2]] });
    const page = attendance(first, second);
    expect(page.rows.map((row) => row.name)).toEqual(NAMES);
    expect(page.rows[0]!.cells.every((cell) => cell.state === "read")).toBe(true);
    expect(page.rows.slice(1).every((row) => row.cells.every((cell) => cell.state === "doubt" && cell.reason === "row"))).toBe(true);
  });

  it("trusts a row when the two readings spell the same child slightly differently", () => {
    const first = pass([["P", "A"]], [1, 0]);
    const second = parsePass({ ...first, rows: [{ name: "Ash K", marks: ["P", "A"] }] });
    expect(attendance(first, second).rows[0]!.cells.every((cell) => cell.state === "read")).toBe(true);
  });

  it("keeps a written total only when both readings saw the same number", () => {
    const page = attendance(pass([["P", "P"]], [1, 1]), pass([["P", "P"]], [1, 7]));
    expect(page.written).toEqual([1, null]);
  });

  it("rejects answers that are not a register or reading sheet", () => {
    expect(() => parsePass({ kind: "attendance", centre: "Rampur", dates: ["2/11"], rows: [], totals: [] })).toThrow(ReadError);
    expect(() => parsePass({ kind: "reading", centre: "Rampur", date: "2026-09-01", rows: [{ name: "A", level: "Fluent" }] })).toThrow(
      ReadError,
    );
  });
});

describe("checking a day against the total on paper", () => {
  const both = (marks: string[][], totals: (number | null)[]) => attendance(pass(marks, totals), pass(marks, totals));

  it("passes a day whose marks add up to the written total", () => {
    expect(checkDay(both([["P", "A"], ["P", "P"]], [2, 1]), 0)).toEqual({ state: "match", total: 2 });
  });

  it("holds a day whose marks do not add up until a person decides", () => {
    const page = both([["P", "A"], ["P", "P"]], [2, 2]);
    expect(checkDay(page, 1)).toEqual({ state: "mismatch", counted: 1, written: 2 });
    expect(openFlags(page)).toBe(1);
    expect(checkDay(acceptDay(page, 1), 1)).toEqual({ state: "accepted", counted: 1, written: 2 });
    expect(openFlags(acceptDay(page, 1))).toBe(0);
  });

  it("clears the hold when a person corrects the misread mark", () => {
    const page = fixMark(both([["P", "A"], ["P", "P"]], [2, 2]), 0, 1, "P");
    expect(checkDay(page, 1)).toEqual({ state: "match", total: 2 });
    expect(openFlags(page)).toBe(0);
  });

  it("cannot pass a day while a mark in it is unread", () => {
    const page = attendance(pass([["?", "P"]], [1, 1]), pass([["P", "P"]], [1, 1]));
    expect(checkDay(page, 0).state).toBe("open");
    expect(openFlags(page)).toBe(1);
    expect(checkDay(fixMark(page, 0, 0, "P"), 0)).toEqual({ state: "match", total: 1 });
  });
});
