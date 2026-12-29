"use client";

import { useRef, useState } from "react";
import { CATEGORIES, DIFFICULTIES, LANGUAGES } from "@/lib/problems/types";
import type { ProblemInfo } from "@/lib/room-api";
import { TONE } from "./problem-panel";

/** A list that can be searched and filtered. `children` draws one row. */
export function ProblemList({ problems, children }: { problems: ProblemInfo[]; children: (p: ProblemInfo, row: React.ReactNode) => React.ReactNode }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = problems.filter((p) =>
    (!category || p.category === category) && (!difficulty || p.difficulty === difficulty) &&
    words.every((w) => `${p.title} ${p.category} ${p.languages.map((l) => LANGUAGES[l]).join(" ")}`.toLowerCase().includes(w)));

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input type="search" className="field" aria-label="Search problems" placeholder="Search by name or language" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="field" aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="field" aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option value="">Any difficulty</option>
          {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>
      <p role="status" className="mt-3 text-sm text-mute">{found.length === 1 ? "1 problem" : `${found.length} problems`}</p>
      <ul className="mt-2 divide-y divide-line border-y border-line empty:hidden">
        {found.map((p) => (
          <li key={p.slug}>
            {children(p, (
              <>
                <span className="flex items-baseline justify-between gap-4">
                  <span className="font-medium">{p.title}</span>
                  <span className={`text-sm ${TONE[p.difficulty]}`}>{p.difficulty}</span>
                </span>
                <span className="text-sm text-mute">{p.category} · {p.languages.map((l) => LANGUAGES[l]).join(", ")}</span>
              </>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

type Props = { id?: string; problems: ProblemInfo[]; value: { slug: string; title: string } | null; onPick: (problem: ProblemInfo) => void };

/** A button that shows the chosen problem and opens the list. */
export function ProblemPicker({ id, problems, value, onPick }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button id={id} type="button" className="field flex items-center justify-between gap-2 text-left font-normal" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()} disabled={!problems.length}>
        <span className="truncate">{value?.title ?? "Loading…"}</span>
        <span className="text-mute" aria-hidden>Change</span>
      </button>
      <dialog ref={dialog} aria-label="Choose a problem" onClose={(e) => e.stopPropagation()}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto h-[min(40rem,calc(100dvh-1.5rem))] w-[min(36rem,calc(100vw-1.5rem))] rounded-lg border border-line bg-panel p-0 text-fg backdrop:bg-black/60">
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">Choose a problem</h2>
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <ProblemList problems={problems}>
            {(p, row) => (
              <button type="button" aria-current={p.slug === value?.slug || undefined} className="block w-full py-3 text-left hover:text-accent aria-[current]:text-accent"
                onClick={() => {
                  dialog.current?.close();
                  onPick(p);
                }}>{row}</button>
            )}
          </ProblemList>
        </div>
      </dialog>
    </>
  );
}
