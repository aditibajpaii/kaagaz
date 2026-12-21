"use client";

import { ArrowRight02Icon, CameraAdd01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import { useState, type DragEvent } from "react";
import { pageTitle } from "@/lib/labels";
import { openFlags } from "@/lib/register";
import type { Item } from "@/lib/workbench";
import { Button, buttonClass } from "../_ui/Button";
import { Sheet } from "../_ui/Sheet";
import { Tag } from "../_ui/Tag";
import styles from "./photos.module.css";

function images(list: FileList | null): File[] {
  return [...(list ?? [])].filter((file) => file.type.startsWith("image/"));
}

function Status({ item }: { item: Item }) {
  if (item.status === "reading") return <Tag tone="open">Reading twice</Tag>;
  if (item.status === "failed") return <Tag tone="held">Could not read</Tag>;
  const flags = openFlags(item.page);
  return flags > 0 ? <Tag tone="held">{flags === 1 ? "1 to check" : `${flags} to check`}</Tag> : <Tag tone="cleared">All clear</Tag>;
}

export function Photos({
  items,
  onPhotos,
  onSamples,
  onRetry,
  onNext,
}: {
  items: Item[];
  onPhotos: (files: File[]) => void;
  onSamples: () => void;
  onRetry: (item: Item) => void;
  onNext: () => void;
}) {
  const [over, setOver] = useState(false);
  const read = items.filter((item) => item.status === "read").length;
  const reading = items.some((item) => item.status === "reading");

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setOver(false);
    const files = images(event.dataTransfer.files);
    if (files.length > 0) onPhotos(files);
  }

  return (
    <>
      <section className="intro">
        <h1>Paper registers in. A programme dashboard out.</h1>
        <p className="lede">
          Photograph the attendance registers and reading checks your centres already keep. Kaagaz reads every mark twice,
          checks its count against the total written on the page, and asks you only about the marks it is not sure of.
        </p>
      </section>

      <Sheet
        className={styles.drop}
        data-over={over || undefined}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <HugeiconsIcon icon={CameraAdd01Icon} size={28} strokeWidth={1.5} aria-hidden="true" />
        <div className={styles.dropText}>
          <h2>Drop photos of registers and reading sheets</h2>
          <p>One page per photo. JPG or PNG, up to 8 MB each.</p>
        </div>
        <div className={styles.actions}>
          <label className={buttonClass("primary")}>
            Choose photos
            <input
              type="file"
              accept="image/*"
              multiple
              className="visually-hidden"
              onChange={(event) => {
                const files = images(event.currentTarget.files);
                if (files.length > 0) onPhotos(files);
                event.currentTarget.value = "";
              }}
            />
          </label>
          <Button variant="secondary" onClick={onSamples}>
            Use the sample fortnight
          </Button>
        </div>
        <p className={styles.fine}>
          The sample is made up: 10 pages from three learning centres of an imaginary NGO. No real children.
        </p>
      </Sheet>

      {items.length > 0 ? (
        <section className={styles.tray} aria-labelledby="tray-title">
          <div className={styles.trayHead}>
            <h2 id="tray-title" aria-live="polite">
              {reading ? `Read ${read} of ${items.length} pages` : `${read} of ${items.length} pages read`}
            </h2>
            <Button onClick={onNext} disabled={read === 0}>
              Check the marks
              <HugeiconsIcon icon={ArrowRight02Icon} size={18} strokeWidth={1.8} aria-hidden="true" />
            </Button>
          </div>
          <ul className={styles.cards}>
            {items.map((item) => (
              <li key={item.id} className={styles.card} data-status={item.status}>
                <div className={styles.thumb}>
                  <Image src={item.src} alt="" width={360} height={480} unoptimized />
                </div>
                <div className={styles.caption}>
                  <p className={styles.title}>{item.status === "read" ? pageTitle(item.page) : item.name}</p>
                  <Status item={item} />
                  {item.status === "failed" ? (
                    <>
                      <p className={styles.error}>{item.error}</p>
                      <Button variant="quiet" onClick={() => onRetry(item)}>
                        Try again
                      </Button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
