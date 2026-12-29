import { Fragment } from "react";
import { Level } from "./icons";

type Props = { title: string; difficulty: string; statement: string };

/** Renders `code` spans and paragraphs. Everything is plain text to React. */
export function ProblemPanel({ title, difficulty, statement }: Props) {
  return (
    <div className="p-4">
      <h1 className="text-xl leading-tight font-semibold lg:text-lg">{title}</h1>
      <p className="mt-1"><Level difficulty={difficulty} /></p>
      <div className="mt-3 space-y-2.5 text-base leading-[1.55] lg:text-[15px]">
        {statement.split("\n\n").map((paragraph, i) => (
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
    </div>
  );
}
