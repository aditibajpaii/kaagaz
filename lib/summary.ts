import { shortDate } from "./labels";
import { canonicalName, type SameChild } from "./names";
import { LEVELS, known, type AttendancePage, type Page, type ReadingPage } from "./register";

export type ReadingChange = { from: string; to: string; matched: number; movedUp: number };

export type CentreSummary = {
  centre: string;
  sessions: number;
  children: number;
  regular: number;
  reading: ReadingChange | null;
};

export type Summary = {
  centres: CentreSummary[];
  sessions: number;
  children: number;
  regular: number;
  matched: number;
  movedUp: number;
  unread: number;
  missing: string[];
};

const REGULAR_SHARE = 0.75;

function heldDays(page: AttendancePage): number[] {
  return page.dates.flatMap((_, d) => (page.rows.some((row) => known(row.cells[d]!) === "P") ? [d] : []));
}

function unreadCells(page: Page): number {
  if (page.kind === "reading") return page.rows.filter((row) => row.cell.state === "doubt").length;
  return page.rows.reduce((sum, row) => sum + row.cells.filter((cell) => cell.state === "doubt").length, 0);
}

function readingChange(pages: ReadingPage[], centre: string, merged: SameChild[]): ReadingChange | null {
  if (pages.length < 2) return null;
  const sorted = [...pages].sort((a, b) => a.date.localeCompare(b.date));
  const levelsOf = (page: ReadingPage) =>
    new Map(
      page.rows.flatMap((row) => {
        const level = known(row.cell);
        return level ? [[canonicalName(centre, row.name, merged), LEVELS.indexOf(level)] as const] : [];
      }),
    );
  const first = levelsOf(sorted[0]!);
  const last = levelsOf(sorted.at(-1)!);
  const both = [...first.keys()].filter((name) => last.has(name));
  return {
    from: sorted[0]!.date,
    to: sorted.at(-1)!.date,
    matched: both.length,
    movedUp: both.filter((name) => last.get(name)! > first.get(name)!).length,
  };
}

export function summarise(pages: Page[], merged: SameChild[]): Summary {
  const registers = pages.filter((page): page is AttendancePage => page.kind === "attendance");
  const checks = pages.filter((page): page is ReadingPage => page.kind === "reading");
  const centres = [...new Set(pages.map((page) => page.centre))].sort();
  const weeks = [...new Set(registers.map((page) => page.dates[0]!))].sort();
  const missing: string[] = [];

  const rows = centres.map((centre): CentreSummary => {
    const own = registers.filter((page) => page.centre === centre);
    const ownChecks = checks.filter((page) => page.centre === centre);
    const present = new Map<string, number>();
    const listed = new Map<string, number>();
    let sessions = 0;
    for (const page of own) {
      const held = heldDays(page);
      sessions += held.length;
      for (const row of page.rows) {
        const name = canonicalName(centre, row.name, merged);
        listed.set(name, (listed.get(name) ?? 0) + held.length);
        present.set(name, (present.get(name) ?? 0) + held.filter((d) => known(row.cells[d]!) === "P").length);
      }
    }
    for (const week of weeks) {
      if (own.length > 0 && !own.some((page) => page.dates[0] === week)) {
        missing.push(`${centre}: no register for the week of ${shortDate(week)}`);
      }
    }
    const reading = readingChange(ownChecks, centre, merged);
    if (ownChecks.length === 1) missing.push(`${centre}: only one reading check, so no change can be shown yet`);
    if (ownChecks.length === 0) missing.push(`${centre}: no reading check`);
    const checked = new Set(ownChecks.flatMap((page) => page.rows.map((row) => canonicalName(centre, row.name, merged))));
    const unchecked = [...listed.keys()].filter((name) => ownChecks.length > 0 && !checked.has(name)).length;
    if (unchecked > 0) missing.push(`${centre}: ${unchecked} ${unchecked === 1 ? "child has" : "children have"} no reading check`);
    return {
      centre,
      sessions,
      children: listed.size,
      regular: [...listed].filter(([name, days]) => days > 0 && (present.get(name) ?? 0) / days >= REGULAR_SHARE).length,
      reading,
    };
  });

  const unread = pages.reduce((sum, page) => sum + unreadCells(page), 0);
  if (unread > 0) missing.push(`${unread} ${unread === 1 ? "mark is" : "marks are"} still unread and left out of every number`);

  return {
    centres: rows,
    sessions: rows.reduce((sum, row) => sum + row.sessions, 0),
    children: rows.reduce((sum, row) => sum + row.children, 0),
    regular: rows.reduce((sum, row) => sum + row.regular, 0),
    matched: rows.reduce((sum, row) => sum + (row.reading?.matched ?? 0), 0),
    movedUp: rows.reduce((sum, row) => sum + (row.reading?.movedUp ?? 0), 0),
    unread,
    missing,
  };
}
