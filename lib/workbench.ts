import { normalise, pairKey, similarNames, type SameChild } from "./names";
import { acceptDay, fixLevel, fixMark, openFlags, type Level, type Mark, type Page } from "./register";

export type Source = { kind: "recorded"; model: string; recordedAt: string } | { kind: "live"; model: string };
export type Step = "photos" | "check" | "dashboard";

type Base = { id: string; name: string; src: string };
export type Item =
  | (Base & { status: "reading" })
  | (Base & { status: "failed"; error: string })
  | (Base & { status: "read"; page: Page; source: Source });

export type State = { step: Step; items: Item[]; selected: string | null; merged: SameChild[]; decided: string[] };

export type Action =
  | { type: "add"; items: Base[] }
  | { type: "read"; id: string; page: Page; source: Source }
  | { type: "fail"; id: string; error: string }
  | { type: "retry"; id: string }
  | { type: "fixMark"; id: string; row: number; day: number; value: Mark }
  | { type: "fixLevel"; id: string; row: number; value: Level }
  | { type: "accept"; id: string; day: number }
  | { type: "decide"; pair: SameChild; same: boolean }
  | { type: "select"; id: string }
  | { type: "go"; step: Step };

export const initialState: State = { step: "photos", items: [], selected: null, merged: [], decided: [] };

function editPage(state: State, id: string, edit: (page: Page) => Page): State {
  return {
    ...state,
    items: state.items.map((item) => (item.id === id && item.status === "read" ? { ...item, page: edit(item.page) } : item)),
  };
}

export function reduce(state: State, action: Action): State {
  switch (action.type) {
    case "add": {
      const known = new Set(state.items.map((item) => item.id));
      const fresh = action.items.filter((item) => !known.has(item.id)).map((item) => ({ ...item, status: "reading" as const }));
      return { ...state, items: [...state.items, ...fresh] };
    }
    case "read":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id ? { id: item.id, name: item.name, src: item.src, status: "read", page: action.page, source: action.source } : item,
        ),
      };
    case "fail":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id ? { id: item.id, name: item.name, src: item.src, status: "failed", error: action.error } : item,
        ),
      };
    case "retry":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id && item.status === "failed" ? { id: item.id, name: item.name, src: item.src, status: "reading" } : item,
        ),
      };
    case "fixMark":
      return editPage(state, action.id, (page) => (page.kind === "attendance" ? fixMark(page, action.row, action.day, action.value) : page));
    case "fixLevel":
      return editPage(state, action.id, (page) => (page.kind === "reading" ? fixLevel(page, action.row, action.value) : page));
    case "accept":
      return editPage(state, action.id, (page) => (page.kind === "attendance" ? acceptDay(page, action.day) : page));
    case "decide":
      return {
        ...state,
        decided: [...state.decided, pairKey(action.pair)],
        merged: action.same ? [...state.merged, action.pair] : state.merged,
      };
    case "select":
      return { ...state, selected: action.id };
    case "go":
      return { ...state, step: action.step };
  }
}

export function readPages(state: State): Page[] {
  return state.items.flatMap((item) => (item.status === "read" ? [item.page] : []));
}

export function pendingPairs(state: State): SameChild[] {
  const byCentre = new Map<string, Set<string>>();
  for (const page of readPages(state)) {
    const names = byCentre.get(page.centre) ?? new Set<string>();
    for (const row of page.rows) if (normalise(row.name)) names.add(row.name);
    byCentre.set(page.centre, names);
  }
  return similarNames(byCentre).filter((pair) => !state.decided.includes(pairKey(pair)));
}

export function flagsLeft(state: State): number {
  return readPages(state).reduce((sum, page) => sum + openFlags(page), 0) + pendingPairs(state).length;
}
