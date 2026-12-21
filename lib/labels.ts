import type { Page } from "./register";

function at(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function shortDate(date: string): string {
  return at(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

export function weekday(date: string): string {
  return at(date).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });
}

export function dayOfMonth(date: string): string {
  return String(at(date).getUTCDate());
}

function range(from: string, to: string): string {
  const first = at(from);
  const last = at(to);
  return first.getUTCMonth() === last.getUTCMonth() ? `${first.getUTCDate()}–${shortDate(to)}` : `${shortDate(from)} – ${shortDate(to)}`;
}

export function pageKind(page: Page): string {
  return page.kind === "attendance" ? `Register, ${range(page.dates[0]!, page.dates.at(-1)!)}` : `Reading check, ${shortDate(page.date)}`;
}

export function pageTitle(page: Page): string {
  const kind = pageKind(page);
  return `${page.centre} ${kind.charAt(0).toLowerCase()}${kind.slice(1)}`;
}
