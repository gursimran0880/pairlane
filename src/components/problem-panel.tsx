import { Fragment } from "react";
import { entryName, type Language, type Problem } from "@/lib/problems/types";

export const TONE = { Easy: "text-ok", Medium: "text-accent", Hard: "text-bad" } as const;

type Props = Pick<Problem, "title" | "category" | "difficulty" | "statement" | "functionName" | "setup"> & { language: Language };

/** Renders `code` spans and paragraphs. Everything is plain text to React. */
export function ProblemPanel({ title, category, difficulty, statement, functionName, setup, language }: Props) {
  const text = statement.replaceAll(`${functionName}(`, `${entryName(functionName, language)}(`);
  return (
    <div className="p-4">
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="text-sm text-mute">
        <span className={TONE[difficulty] ?? ""}>{difficulty}</span> · {category}
      </p>
      <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-fg/90">
        {text.split("\n\n").map((paragraph, i) => (
          <p key={i}>
            {paragraph.split("`").map((part, j) =>
              j % 2 ? (
                <code key={j} className="rounded bg-raised px-1 py-0.5 font-mono text-[13px] break-words">{part}</code>
              ) : (
                <Fragment key={j}>{part}</Fragment>
              ),
            )}
          </p>
        ))}
      </div>
      {setup && (
        <>
          <h2 className="mt-5 text-sm font-medium">Tables</h2>
          <pre className="mt-2 rounded-md bg-ink p-3 font-mono text-xs whitespace-pre-wrap text-mute">{setup}</pre>
        </>
      )}
    </div>
  );
}
