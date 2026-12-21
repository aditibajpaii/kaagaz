"use client";

import { useReducer, useRef } from "react";
import type { Page } from "@/lib/register";
import { SAMPLES } from "@/lib/samples";
import { initialState, readPages, reduce, type Item, type Source, type Step } from "@/lib/workbench";
import { Header } from "../_ui/Header";
import { Check } from "./Check";
import { Dashboard } from "./Dashboard";
import { Photos } from "./Photos";

type ReadResponse = { source: Source; page: Page } | { error: string };

export function Workbench() {
  const [state, dispatch] = useReducer(reduce, initialState);
  const uploads = useRef(new Map<string, File>());
  const ready = readPages(state).length > 0;

  async function read(id: string, form: FormData) {
    try {
      const response = await fetch("/api/read", { method: "POST", body: form });
      const result = (await response.json()) as ReadResponse;
      if ("error" in result) dispatch({ type: "fail", id, error: result.error });
      else dispatch({ type: "read", id, page: result.page, source: result.source });
    } catch {
      dispatch({ type: "fail", id, error: "The photo could not be sent. Check the connection and try again." });
    }
  }

  function addPhotos(files: File[]) {
    const added = files.map((file) => ({ file, id: crypto.randomUUID(), name: file.name, src: URL.createObjectURL(file) }));
    dispatch({ type: "add", items: added.map(({ id, name, src }) => ({ id, name, src })) });
    for (const upload of added) {
      uploads.current.set(upload.id, upload.file);
      const form = new FormData();
      form.set("photo", upload.file);
      void read(upload.id, form);
    }
  }

  function addSamples() {
    const fresh = SAMPLES.map((base) => ({ id: `sample-${base}`, name: `${base}.jpg`, src: `/samples/${base}.jpg` })).filter(
      (sample) => !state.items.some((item) => item.id === sample.id),
    );
    dispatch({ type: "add", items: fresh });
    for (const sample of fresh) {
      const form = new FormData();
      form.set("sample", sample.name);
      void read(sample.id, form);
    }
  }

  function retry(item: Item) {
    const form = new FormData();
    const file = uploads.current.get(item.id);
    if (file) form.set("photo", file);
    else form.set("sample", item.name);
    dispatch({ type: "retry", id: item.id });
    void read(item.id, form);
  }

  function go(step: Step) {
    dispatch({ type: "go", step });
    scrollTo({ top: 0 });
  }

  return (
    <>
      <Header
        current={state.step}
        onStep={go}
        steps={[
          { key: "photos", label: "Photos", enabled: true },
          { key: "check", label: "Check", enabled: ready },
          { key: "dashboard", label: "Dashboard", enabled: ready },
        ]}
      />
      <main id="main" className="page">
        {state.step === "photos" ? (
          <Photos
            items={state.items}
            onPhotos={addPhotos}
            onSamples={addSamples}
            onRetry={retry}
            onNext={() => go("check")}
          />
        ) : state.step === "check" ? (
          <Check state={state} dispatch={dispatch} onNext={() => go("dashboard")} />
        ) : (
          <Dashboard state={state} />
        )}
      </main>
    </>
  );
}
