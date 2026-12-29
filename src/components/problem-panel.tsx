import { Fragment } from "react";
import { entryName, type Language, type Problem } from "@/lib/problems/types";
import { Level } from "./icons";

type Props = Pick<Problem, "title" | "category" | "difficulty" | "statement" | "functionName" | "setup"> & { language: Language };

/** Renders `code` spans and paragraphs. Everything is plain text to React. */
export function ProblemPanel({ title, category, difficulty, statement, functionName, setup, language }: Props) {
  const text = statement.replaceAll(`${functionName}(`, `${entryName(functionName, language)}(`);
  return (
    <div className="p-4">
      <h1 className="text-xl leading-tight font-semibold lg:text-lg">{title}</h1>
      <p className="mt-1 flex items-center gap-2 text-sm text-mute"><Level difficulty={difficulty} /> · {category}</p>
      <div className="mt-3 space-y-2.5 text-base leading-[1.55] lg:text-[15px]">
        {text.split("\n\n").map((paragraph, i) => (
          <p key={i}>
            {paragraph.split("`").map((part, j) =>
              j % 2 ? (
                <code key={j} className="rounded-[5px] bg-raised px-1.5 py-px font-mono text-sm lg:text-[13px] break-words">{part}</code>
              ) : (
                <Fragment key={j}>{part}</Fragment>
              ),
            )}
          </p>
        ))}
      </div>
      {setup && (
        <>
          <h2 className="mt-5 text-sm font-semibold">Tables</h2>
          <pre className="mt-2 rounded-control bg-raised p-3 font-mono text-[13px] whitespace-pre-wrap">{setup}</pre>
        </>
      )}
    </div>
  );
}
