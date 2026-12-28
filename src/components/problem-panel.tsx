import { Fragment } from "react";

const TONE = { Easy: "text-ok", Medium: "text-accent", Hard: "text-bad" } as const;

type Props = { title: string; difficulty: string; statement: string };

/** Renders `code` spans and paragraphs. Everything is plain text to React. */
export function ProblemPanel({ title, difficulty, statement }: Props) {
  return (
    <div className="p-4">
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className={`text-sm ${TONE[difficulty as keyof typeof TONE] ?? "text-mute"}`}>{difficulty}</p>
      <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-fg/90">
        {statement.split("\n\n").map((paragraph, i) => (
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
    </div>
  );
}
