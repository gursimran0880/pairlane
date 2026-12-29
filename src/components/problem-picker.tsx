"use client";

import { useRef, useState } from "react";
import { CATEGORIES, DIFFICULTIES, LANGUAGES, type Problem } from "@/lib/problems/types";
import type { ProblemInfo } from "@/lib/room-api";
import { Icon, Level, type IconName } from "./icons";
import { Select } from "./select";

const ICON: Record<Problem["category"], IconName> = {
  Algorithms: "algorithms", Debugging: "debugging", "Practical JavaScript": "practical", SQL: "sql", Frontend: "frontend", "System design": "system-design",
};
export const ROW = "flex min-h-14 w-full cursor-pointer items-center gap-3.5 px-2 py-2.5 text-left hover:bg-raised aria-pressed:bg-raised";
const LEVEL: Record<string, IconName> = { Easy: "level-1", Medium: "level-2", Hard: "level-3" };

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
      <div className="flex gap-3.5">
        <label className="relative flex-1">
          <Icon name="search" className="absolute inset-y-0 left-3 my-auto text-mute" />
          <input type="search" className="field pl-10 md:min-h-11" aria-label="Search problems" placeholder="Search by name or language" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <div role="group" aria-label="Difficulty" className="flex gap-0.5 rounded-control border border-edge p-1 max-md:hidden">
          {["", ...DIFFICULTIES].map((d) => (
            <button key={d} type="button" aria-pressed={difficulty === d} onClick={() => setDifficulty(d)}
              className="flex cursor-pointer items-center gap-1.5 rounded-[7px] px-2.5 text-sm font-medium hover:bg-raised aria-pressed:bg-primary aria-pressed:text-on-primary">
              {d && <Icon name={LEVEL[d]} />}{d || "Any"}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3.5 grid grid-cols-2 gap-2.5 md:hidden">
        <label className="text-sm font-semibold">Category
          <Select className="mt-1.5 font-normal" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </label>
        <label className="text-sm font-semibold">Difficulty
          <Select className="mt-1.5 font-normal" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">Any</option>
            {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
          </Select>
        </label>
      </div>
      <div className="mt-3.5 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:gap-5">
        <div role="group" aria-label="Category" className="top-0 space-y-1 self-start max-md:hidden md:sticky">
          {["", ...CATEGORIES].map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
              className="flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-control px-3 text-left text-sm font-medium hover:bg-raised aria-pressed:bg-raised">
              <Icon name={c ? ICON[c as Problem["category"]] : "results"} size={20} />{c || "All categories"}
            </button>
          ))}
        </div>
        <div>
          <p role="status" className="pb-2 text-sm text-mute">{found.length === 1 ? "1 problem" : `${found.length} problems`}</p>
          <ul className="divide-y divide-line border-y border-line empty:hidden">
            {found.map((p) => (
              <li key={p.slug}>
                {children(p, (
                  <>
                    <Icon name={ICON[p.category]} size={20} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-snug font-semibold md:text-[15px]">{p.title}</span>
                      <span className="block text-sm text-mute">{p.category}{p.category !== "SQL" && <span className="max-md:hidden"> · {p.languages.map((l) => LANGUAGES[l]).join(", ")}</span>}</span>
                    </span>
                    <Level difficulty={p.difficulty} className="md:w-20" />
                  </>
                ))}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

type Props = { id?: string; className?: string; note?: string; problems: ProblemInfo[]; value: { slug: string; title: string } | null; onPick: (problem: ProblemInfo) => void };

/** A button that shows the problem in use and opens the list. Nothing changes until "Use this problem". */
export function ProblemPicker({ id, className = "", note, problems, value, onPick }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<ProblemInfo | null>(null);
  return (
    <>
      <button id={id} type="button" className={`field flex items-center justify-between gap-2 text-left font-normal ${className}`} aria-haspopup="dialog" disabled={!problems.length}
        onClick={() => {
          setChosen(null);
          dialog.current?.showModal();
        }}>
        <span className="truncate">{value?.title ?? "Loading…"}</span>
        <Icon name="down" className="text-mute" />
      </button>
      <dialog ref={dialog} aria-label="Choose a problem" onClose={(e) => e.stopPropagation()}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto h-[min(40rem,calc(100dvh-1.5rem))] w-[min(55rem,calc(100vw-1.5rem))] overflow-hidden rounded-panel border border-line bg-panel p-0 font-normal text-fg shadow-float backdrop:bg-[rgb(28_25_23/.66)]">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-3">
            <h2 className="text-xl font-semibold">Choose a problem</h2>
            <button type="button" className="btn btn-quiet btn-square" aria-label="Close" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-4">
            <ProblemList problems={problems}>
              {(p, row) => (
                <button type="button" aria-pressed={p.slug === (chosen ?? value)?.slug} className={ROW} onClick={() => setChosen(p)}>
                  {row}<Icon name="saved" className={p.slug === (chosen ?? value)?.slug ? "" : "invisible"} />
                </button>
              )}
            </ProblemList>
          </div>
          <div className="flex items-center justify-end gap-2.5 border-t border-line px-5 py-3">
            <p className="flex-1 text-sm text-mute">{note}</p>
            <button type="button" className="btn max-md:hidden" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="button" className="btn btn-primary" disabled={!chosen || chosen.slug === value?.slug}
              onClick={() => {
                dialog.current?.close();
                onPick(chosen!);
              }}>Use this problem</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
