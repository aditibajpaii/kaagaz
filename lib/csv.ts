import { known, type Page } from "./register";

function field(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function toCsv(pages: Page[]): string {
  const lines = [["record", "centre", "date", "child", "value", "checked_by"].join(",")];
  for (const page of pages) {
    if (page.kind === "attendance") {
      for (const row of page.rows) {
        page.dates.forEach((date, d) => {
          const cell = row.cells[d]!;
          lines.push(
            ["attendance", page.centre, date, row.name, known(cell) ?? "", cell.state === "fixed" ? "person" : cell.state === "read" ? "ai" : "unread"]
              .map(field)
              .join(","),
          );
        });
      }
    } else {
      for (const row of page.rows) {
        lines.push(
          ["reading", page.centre, page.date, row.name, known(row.cell) ?? "", row.cell.state === "fixed" ? "person" : row.cell.state === "read" ? "ai" : "unread"]
            .map(field)
            .join(","),
        );
      }
    }
  }
  return `${lines.join("\n")}\n`;
}
