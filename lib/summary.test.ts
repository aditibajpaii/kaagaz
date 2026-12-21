import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";
import { similarNames } from "./names";
import { fromPasses, parsePass, type Page } from "./register";
import { summarise } from "./summary";

function page(raw: unknown, other: unknown = raw): Page {
  return fromPasses(parsePass(raw), parsePass(other));
}

const register = (centre: string, dates: string[], rows: [string, string[]][]) => ({
  kind: "attendance",
  centre,
  dates,
  rows: rows.map(([name, marks]) => ({ name, marks })),
  totals: dates.map((_, d) => rows.filter(([, marks]) => marks[d] === "P").length),
});

const check = (centre: string, date: string, rows: [string, string][]) => ({
  kind: "reading",
  centre,
  date,
  rows: rows.map(([name, level]) => ({ name, level })),
});

describe("the programme summary", () => {
  it("counts sessions held, children reached and children who came regularly", () => {
    const summary = summarise(
      [
        page(
          register("Rampur", ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"], [
            ["Asha K", ["P", "P", "P", "A"]],
            ["Ravi M", ["P", "A", "A", "A"]],
          ]),
        ),
      ],
      [],
    );
    expect(summary.sessions).toBe(3);
    expect(summary.children).toBe(2);
    expect(summary.regular).toBe(1);
  });

  it("leaves unread marks out of every number and says so", () => {
    const first = register("Rampur", ["2026-11-02"], [
      ["Asha K", ["P"]],
      ["Ravi M", ["?"]],
    ]);
    const summary = summarise([page(first)], []);
    expect(summary.sessions).toBe(1);
    expect(summary.unread).toBe(1);
    expect(summary.missing).toContain("1 mark is still unread and left out of every number");
  });

  it("counts a child once when a person confirms two spellings are the same child", () => {
    const pages = [
      page(register("Rampur", ["2026-11-02"], [["Priyanka S", ["P"]]])),
      page(register("Rampur", ["2026-11-09"], [["Pryanka S", ["P"]]])),
    ];
    const pair = similarNames(new Map([["Rampur", new Set(["Priyanka S", "Pryanka S"])]]));
    expect(pair).toEqual([{ centre: "Rampur", names: ["Priyanka S", "Pryanka S"] }]);
    expect(summarise(pages, []).children).toBe(2);
    expect(summarise(pages, pair).children).toBe(1);
  });

  it("does not pair children whose last initials differ", () => {
    expect(similarNames(new Map([["Rampur", new Set(["Asha K", "Asha M"])]]))).toEqual([]);
  });

  it("reports change in reading level only for children checked at both points", () => {
    const summary = summarise(
      [
        page(check("Rampur", "2026-09-01", [["Asha K", "Letter"], ["Ravi M", "Word"], ["Sonu P", "Beginner"]])),
        page(check("Rampur", "2026-12-01", [["Asha K", "Word"], ["Ravi M", "Word"], ["Neha T", "Story"]])),
      ],
      [],
    );
    expect(summary.centres[0]!.reading).toEqual({ from: "2026-09-01", to: "2026-12-01", matched: 2, movedUp: 1 });
  });

  it("names the gaps instead of counting them as zero", () => {
    const summary = summarise(
      [
        page(register("Rampur", ["2026-11-02"], [["Asha K", ["P"]]])),
        page(register("Rampur", ["2026-11-09"], [["Asha K", ["P"]]])),
        page(register("Basantpur", ["2026-11-02"], [["Golu S", ["P"]]])),
        page(check("Basantpur", "2026-09-01", [["Golu S", "Letter"]])),
      ],
      [],
    );
    expect(summary.missing).toEqual([
      "Basantpur: no register for the week of 9 Nov",
      "Basantpur: only one reading check, so no change can be shown yet",
      "Rampur: no reading check",
    ]);
  });
});

describe("the spreadsheet export", () => {
  it("writes one row per mark and says who checked it", () => {
    const pages = [page(register("Rampur", ["2026-11-02"], [["Asha K", ["P"]], ["Ravi, M", ["?"]]]))];
    expect(toCsv(pages).trim().split("\n")).toEqual([
      "record,centre,date,child,value,checked_by",
      "attendance,Rampur,2026-11-02,Asha K,P,ai",
      'attendance,Rampur,2026-11-02,"Ravi, M",,unread',
    ]);
  });
});
