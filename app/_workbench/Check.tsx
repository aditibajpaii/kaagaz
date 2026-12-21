"use client";

import { Alert02Icon, ArrowRight02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import type { Dispatch } from "react";
import { dayOfMonth, pageKind, pageTitle, shortDate, weekday } from "@/lib/labels";
import { pairKey } from "@/lib/names";
import {
  LEVELS,
  checkDay,
  openFlags,
  type AttendancePage,
  type Cell,
  type DayCheck,
  type Mark,
  type ReadingPage,
} from "@/lib/register";
import { flagsLeft, pendingPairs, type Action, type Item, type Source, type State } from "@/lib/workbench";
import { Button } from "../_ui/Button";
import { Sheet } from "../_ui/Sheet";
import { Stamp } from "../_ui/Stamp";
import { Tag } from "../_ui/Tag";
import styles from "./check.module.css";

type ReadItem = Extract<Item, { status: "read" }>;
type Doubtful<T> = Extract<Cell<T>, { state: "doubt" }>;

const MARK_WORD: Record<Mark, string> = { P: "present", A: "absent" };

const DOUBT_TEXT: Record<Doubtful<string>["reason"], string> = {
  unsure: "Unclear on the paper",
  disagree: "The two readings disagree",
  row: "The two readings saw a different child on this row",
};

function doubtText<T>(cell: Doubtful<T>): string {
  return DOUBT_TEXT[cell.reason];
}

function SourceTag({ source }: { source: Source }) {
  return source.kind === "recorded" ? (
    <Tag tone="open">
      Recorded reading by {source.model}, {shortDate(source.recordedAt.slice(0, 10))}
    </Tag>
  ) : (
    <Tag tone="ink">Read just now by {source.model}</Tag>
  );
}

function MarkCell({
  cell,
  open,
  label,
  onPick,
}: {
  cell: Cell<Mark>;
  open: boolean;
  label: string;
  onPick: (value: Mark) => void;
}) {
  if (cell.state === "doubt") {
    return (
      <span className={styles.pick} title={doubtText(cell)}>
        {(["P", "A"] as const).map((value) => (
          <button key={value} type="button" aria-label={`${label}: ${MARK_WORD[value]}`} onClick={() => onPick(value)}>
            {value}
          </button>
        ))}
      </span>
    );
  }
  const other: Mark = cell.value === "P" ? "A" : "P";
  if (open || cell.state === "fixed") {
    return (
      <button
        type="button"
        className={styles.toggle}
        data-fixed={cell.state === "fixed" || undefined}
        aria-label={`${label}: ${MARK_WORD[cell.value]}. Change to ${MARK_WORD[other]}`}
        onClick={() => onPick(other)}
      >
        {cell.value}
      </button>
    );
  }
  return <span>{cell.value}</span>;
}

function DayMark({ check }: { check: DayCheck }) {
  switch (check.state) {
    case "match":
      return (
        <span className={styles.ok}>
          <HugeiconsIcon icon={Tick02Icon} size={16} strokeWidth={2.2} aria-hidden="true" />
          <span className="visually-hidden">Adds up</span>
        </span>
      );
    case "accepted":
      return <span className={styles.kept}>Kept</span>;
    case "mismatch":
      return (
        <span className={styles.off}>
          <HugeiconsIcon icon={Alert02Icon} size={16} strokeWidth={2} aria-hidden="true" />
          <span className="visually-hidden">Does not add up</span>
        </span>
      );
    case "open":
      return <span className={styles.wait}>{check.written === null ? "No total" : "Waiting"}</span>;
  }
}

function AttendanceGrid({ item, page, dispatch }: { item: ReadItem; page: AttendancePage; dispatch: Dispatch<Action> }) {
  const days = page.dates.map((_, d) => checkDay(page, d));
  const unsure = page.dates.map((_, d) => page.rows.some((row) => row.cells[d]?.state === "doubt"));
  return (
    <table className={styles.grid}>
      <caption className="visually-hidden">Marks read from the {pageTitle(page)}</caption>
      <thead>
        <tr>
          <th scope="col">Child</th>
          {page.dates.map((date, d) => (
            <th key={date} scope="col" data-day={days[d]!.state}>
              <span className={styles.weekday}>{weekday(date)}</span>
              {dayOfMonth(date)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {page.rows.map((row, r) => (
          <tr key={`${row.name}-${r}`}>
            <th scope="row">{row.name}</th>
            {row.cells.map((cell, d) => (
              <td key={d} data-state={cell.state} data-day={days[d]!.state}>
                <MarkCell
                  cell={cell}
                  open={days[d]!.state === "mismatch"}
                  label={`${row.name}, ${shortDate(page.dates[d]!)}`}
                  onPick={(value) => dispatch({ type: "fixMark", id: item.id, row: r, day: d, value })}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Total on paper</th>
          {page.written.map((written, d) => (
            <td key={d} data-day={days[d]!.state}>
              {written ?? "?"}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row">Marks add up to</th>
          {days.map((check, d) => (
            <td key={d} data-day={check.state}>
              {check.state === "match" ? check.total : check.counted}
              {unsure[d] ? "+?" : ""}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row">
            <span className="visually-hidden">Does it add up</span>
          </th>
          {days.map((check, d) => (
            <td key={d} data-day={check.state}>
              <DayMark check={check} />
            </td>
          ))}
        </tr>
      </tfoot>
    </table>
  );
}

function AttendanceNotes({ item, page, dispatch }: { item: ReadItem; page: AttendancePage; dispatch: Dispatch<Action> }) {
  const doubts = page.rows.reduce((sum, row) => sum + row.cells.filter((cell) => cell.state === "doubt").length, 0);
  return (
    <>
      {doubts > 0 ? (
        <p className="notice" data-tone="doubt">
          {doubts === 1 ? "1 mark is highlighted" : `${doubts} marks are highlighted`} because the paper is unclear or the two
          readings disagree. Pick P or A from the photo.
        </p>
      ) : null}
      {page.dates.map((date, d) => {
        const check = checkDay(page, d);
        if (check.state === "accepted") {
          return (
            <p key={date} className="notice">
              {weekday(date)} {shortDate(date)}: you kept the marks. The total on paper says {check.written}, the marks add up to{" "}
              {check.counted}.
            </p>
          );
        }
        if (check.state !== "mismatch") return null;
        return (
          <div key={date} className={`notice ${styles.mismatch}`} data-tone="held">
            <p>
              <strong>
                {weekday(date)} {shortDate(date)}: the total on paper says {check.written}, but the marks add up to {check.counted}.
              </strong>{" "}
              If a mark was read wrong, click it in the grid to change it. If every mark is right, the total was added up wrong on
              paper.
            </p>
            <Button variant="secondary" onClick={() => dispatch({ type: "accept", id: item.id, day: d })}>
              Marks are right
            </Button>
          </div>
        );
      })}
    </>
  );
}

function ReadingGrid({ item, page, dispatch }: { item: ReadItem; page: ReadingPage; dispatch: Dispatch<Action> }) {
  return (
    <table className={styles.levels}>
      <caption className="visually-hidden">Reading levels read from the {pageTitle(page)}</caption>
      <thead>
        <tr>
          <th scope="col">Child</th>
          <th scope="col">Reading level</th>
        </tr>
      </thead>
      <tbody>
        {page.rows.map((row, r) => (
          <tr key={`${row.name}-${r}`}>
            <th scope="row">{row.name}</th>
            <td data-state={row.cell.state}>
              {row.cell.state === "doubt" ? (
                <span className={styles.pick} title={doubtText(row.cell)}>
                  {LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-label={`${row.name}: ${level}`}
                      onClick={() => dispatch({ type: "fixLevel", id: item.id, row: r, value: level })}
                    >
                      {level}
                    </button>
                  ))}
                </span>
              ) : (
                <span data-fixed={row.cell.state === "fixed" || undefined} className={styles.level}>
                  {row.cell.value}
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Pairs({ state, dispatch }: { state: State; dispatch: Dispatch<Action> }) {
  const pairs = pendingPairs(state);
  if (pairs.length === 0) return null;
  return (
    <Sheet className={styles.pairs}>
      <div>
        <h2>Same child?</h2>
        <p>These names are spelled differently on different pages. Counting them once keeps the numbers right.</p>
      </div>
      <ul>
        {pairs.map((pair) => (
          <li key={pairKey(pair)}>
            <p>
              <strong>{pair.names[0]}</strong> and <strong>{pair.names[1]}</strong>, {pair.centre}
            </p>
            <div className={styles.pairActions}>
              <Button variant="secondary" onClick={() => dispatch({ type: "decide", pair, same: true })}>
                Same child
              </Button>
              <Button variant="quiet" onClick={() => dispatch({ type: "decide", pair, same: false })}>
                Different children
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

export function Check({ state, dispatch, onNext }: { state: State; dispatch: Dispatch<Action>; onNext: () => void }) {
  const items = state.items.filter((item): item is ReadItem => item.status === "read");
  const current = items.find((item) => item.id === state.selected) ?? items[0];
  if (!current) return null;
  const page = current.page;
  const left = flagsLeft(state);

  return (
    <>
      <section className={`intro ${styles.intro}`}>
        <h1>Check only what the AI was unsure of</h1>
        <p className="lede">
          Every page was read twice. A mark is done when both readings agree and its day adds up to the total on paper. The
          rest is highlighted for you.
        </p>
      </section>

      <Pairs state={state} dispatch={dispatch} />

      <div className={styles.layout}>
        <nav aria-label="Pages" className={styles.pages}>
          <ul>
            {items.map((item) => {
              const flags = openFlags(item.page);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={styles.pageButton}
                    aria-current={item.id === current.id ? "page" : undefined}
                    onClick={() => dispatch({ type: "select", id: item.id })}
                  >
                    <Image src={item.src} alt="" width={60} height={80} unoptimized className={styles.pageThumb} />
                    <span className={styles.pageName}>
                      <strong>{item.page.centre}</strong> {pageKind(item.page)}
                    </span>
                    <span className={styles.count} data-clear={flags === 0 || undefined}>
                      {flags === 0 ? (
                        <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={2.4} aria-label="All clear" />
                      ) : (
                        <span aria-label={`${flags} to check`}>{flags}</span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <section className={styles.detail} aria-labelledby="page-title">
          <div className={styles.detailHead}>
            <h2 id="page-title">{pageTitle(page)}</h2>
            <SourceTag source={current.source} />
          </div>
          <div className={styles.split}>
            <figure className={styles.photo}>
              <Image src={current.src} alt={`Photo of the ${pageTitle(page)}`} width={900} height={1200} unoptimized />
              <figcaption>
                <a href={current.src} target="_blank" rel="noreferrer">
                  Open the photo full size
                </a>
              </figcaption>
            </figure>
            <div className={styles.work}>
              {page.kind === "attendance" ? <AttendanceNotes item={current} page={page} dispatch={dispatch} /> : null}
              <Sheet className={styles.sheet}>
                {page.kind === "attendance" ? (
                  <AttendanceGrid item={current} page={page} dispatch={dispatch} />
                ) : (
                  <ReadingGrid item={current} page={page} dispatch={dispatch} />
                )}
              </Sheet>
            </div>
          </div>
        </section>
      </div>

      <div className={styles.bar}>
        {left > 0 ? (
          <p>
            <strong>{left === 1 ? "1 thing needs you" : `${left} things need you`}</strong> across all pages. Anything left open
            stays out of the numbers.
          </p>
        ) : (
          <Stamp tone="cleared">All checked</Stamp>
        )}
        <Button onClick={onNext}>
          See the dashboard
          <HugeiconsIcon icon={ArrowRight02Icon} size={18} strokeWidth={1.8} aria-hidden="true" />
        </Button>
      </div>
    </>
  );
}
