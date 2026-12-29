"use client";

import { useEffect, useRef } from "react";
import { basicSetup } from "codemirror";
import { indentWithTab } from "@codemirror/commands";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql, SQLDialect } from "@codemirror/lang-sql";
import { oneDarkHighlightStyle } from "@codemirror/theme-one-dark";
import { indentUnit, syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec, type Extension } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import type { Language } from "@/lib/problems/types";

const theme = EditorView.theme(
  {
    "&": { height: "100%", color: "var(--color-fg)", backgroundColor: "var(--color-ink)" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.6" },
    ".cm-content": { padding: "12px 0", caretColor: "var(--color-accent)" },
    ".cm-cursor": { borderLeftColor: "var(--color-accent)", borderLeftWidth: "2px" },
    ".cm-gutters": { backgroundColor: "var(--color-ink)", color: "#66717e", border: "none" },
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#ffffff08" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground": {
      backgroundColor: "#3a4a5e !important",
    },
    ".cm-tooltip": { backgroundColor: "var(--color-raised)", border: "1px solid var(--color-line)" },
  },
  { dark: true },
);

// The full SQLite list suggests hundreds of rare words, so name the useful ones.
const dialect = SQLDialect.define({
  keywords: "select from where and or not in is null like between exists case when then else end as distinct all join left right full inner outer cross on using group by having order asc desc nulls first last limit offset union intersect except with recursive over partition rows range unbounded preceding following current row values insert into update set delete create table",
  types: "integer text real numeric blob date",
  builtin: "count sum avg min max total coalesce ifnull nullif round abs length lower upper trim substr replace instr group_concat row_number rank dense_rank lag lead first_value last_value ntile strftime julianday cast",
});
/** { customers: ["id", "name"] } from the CREATE TABLE lines of a problem. */
const schemaOf = (tables = "") => Object.fromEntries(
  [...tables.matchAll(/CREATE TABLE (\w+) \((.*)\);/g)].map(([, name, columns]) => [name, columns.split(",").map((c) => c.trim().split(" ")[0])]),
);

const SUPPORT: Record<Language, (tables?: string) => Extension> = {
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  python: () => [python(), indentUnit.of("    ")],
  sql: (tables) => sql({ dialect, schema: schemaOf(tables), upperCaseKeywords: true }),
  html: () => html(),
  text: () => EditorView.lineWrapping,
};

type Props = {
  language: Language;
  /** The CREATE TABLE lines of an SQL problem, for suggestions. */
  tables?: string;
  initialDoc: string;
  /** Read once, when the editor mounts. Change `key` to rebuild it. */
  extensions?: Extension;
  readOnly?: boolean;
  onChange?: (doc: string) => void;
  onRun?: () => void;
};

export function CodeEditor({ language, tables, initialDoc, extensions = [], readOnly = false, onChange, onRun }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onChange, onRun });
  useEffect(() => {
    callbacks.current = { onChange, onRun };
  });

  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: initialDoc,
        extensions: [
          Prec.highest(
            keymap.of([{ key: "Mod-Enter", preventDefault: true, run: () => (callbacks.current.onRun?.(), true) }]),
          ),
          extensions,
          basicSetup,
          keymap.of([indentWithTab]),
          SUPPORT[language](tables),
          syntaxHighlighting(oneDarkHighlightStyle),
          theme,
          EditorState.readOnly.of(readOnly),
          EditorView.contentAttributes.of({ "aria-label": "Code editor. Press Escape, then Tab, to leave." }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) callbacks.current.onChange?.(u.state.doc.toString());
          }),
        ],
      }),
    });
    return () => view.destroy();
    // The editor owns its document after mounting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={host} className="h-full min-h-0 overflow-hidden text-base sm:text-sm" data-testid="editor" />;
}
