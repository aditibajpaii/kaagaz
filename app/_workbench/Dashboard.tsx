"use client";

import { Download04Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toCsv } from "@/lib/csv";
import { shortDate } from "@/lib/labels";
import { summarise } from "@/lib/summary";
import { readPages, type State } from "@/lib/workbench";
import { Button } from "../_ui/Button";
import { Sheet } from "../_ui/Sheet";
import styles from "./dashboard.module.css";

function Figure({ label, value, unit, note }: { label: string; value: string; unit: string; note: string }) {
  return (
    <Sheet className={styles.figure}>
      <h2 className={styles.label}>{label}</h2>
      <p className={styles.value}>{value}</p>
      <p className={styles.unit}>{unit}</p>
      <p className={styles.note}>{note}</p>
    </Sheet>
  );
}

export function Dashboard({ state }: { state: State }) {
  const pages = readPages(state);
  const summary = summarise(pages, state.merged);
  const dates = pages.flatMap((page) => (page.kind === "attendance" ? page.dates : [])).sort();
  const span = dates.length > 0 ? `, registers from ${shortDate(dates[0]!)} to ${shortDate(dates.at(-1)!)}` : "";
  const measured = summary.matched > 0;

  function download() {
    const url = URL.createObjectURL(new Blob([toCsv(pages)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "kaagaz-records.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <section className="intro">
        <h1>What the paper says</h1>
        <p className="lede">
          From {pages.length} {pages.length === 1 ? "page" : "pages"} across {summary.centres.length}{" "}
          {summary.centres.length === 1 ? "centre" : "centres"}
          {span}. Only marks that both readings agreed on, or that a person checked, are counted.
        </p>
      </section>

      <div className={styles.figures}>
        <Figure
          label="What we did"
          value={String(summary.sessions)}
          unit="sessions held"
          note="Days with at least one child marked present."
        />
        <Figure
          label="Who we reached"
          value={String(summary.children)}
          unit="children on the registers"
          note={`${summary.regular} came to at least three in every four sessions.`}
        />
        <Figure
          label="What changed"
          value={measured ? `${summary.movedUp} of ${summary.matched}` : "Not yet"}
          unit={measured ? "children moved up a reading level" : "needs two reading checks"}
          note="First and latest reading check compared. This shows change, not its cause."
        />
      </div>

      <div className={styles.lower}>
        <Sheet className={styles.table}>
          <table>
            <caption>By centre</caption>
            <thead>
              <tr>
                <th scope="col">Centre</th>
                <th scope="col" className={styles.num}>
                  Sessions
                </th>
                <th scope="col" className={styles.num}>
                  Children
                </th>
                <th scope="col" className={styles.num}>
                  Came regularly
                </th>
                <th scope="col" className={styles.num}>
                  Moved up a level
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.centres.map((centre) => (
                <tr key={centre.centre}>
                  <th scope="row">{centre.centre}</th>
                  <td className={styles.num}>{centre.sessions}</td>
                  <td className={styles.num}>{centre.children}</td>
                  <td className={styles.num}>{centre.regular}</td>
                  <td className={styles.num}>
                    {centre.reading ? `${centre.reading.movedUp} of ${centre.reading.matched}` : "Not measured"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Sheet>

        <Sheet className={styles.missing}>
          <h2>What&rsquo;s missing</h2>
          {summary.missing.length > 0 ? (
            <ul>
              {summary.missing.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : (
            <p>Nothing. Every centre has its registers and two reading checks.</p>
          )}
        </Sheet>
      </div>

      <div className={styles.export}>
        <Button onClick={download}>
          Download for Excel (.csv)
          <HugeiconsIcon icon={Download04Icon} size={18} strokeWidth={1.8} aria-hidden="true" />
        </Button>
        <p>One row per mark, with who checked it: the AI, a person, or still unread.</p>
      </div>
    </>
  );
}
