"use client";

import { useEffect, useRef } from "react";
import { basicSetup } from "codemirror";
import { indentWithTab } from "@codemirror/commands";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql, SQLDialect } from "@codemirror/lang-sql";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec, type Extension } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import type { Language } from "@/lib/problems/types";

// Colours are variables, so the editor follows the theme without being rebuilt.
const theme = EditorView.theme({
  "&": { height: "100%", color: "var(--code-text)", backgroundColor: "var(--color-ink)" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.65", fontVariantLigatures: "none" },
  ".cm-content": { padding: "12px 0", caretColor: "var(--color-accent)" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--color-accent)", borderLeftWidth: "2px" },
  ".cm-gutters": { backgroundColor: "var(--color-ink)", color: "var(--code-gutter)", border: "none" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "color-mix(in srgb, var(--color-fg) 6%, transparent)" },
  ".cm-activeLineGutter": { color: "var(--color-mute)" },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground": {
    backgroundColor: "color-mix(in srgb, var(--color-accent) 30%, transparent) !important",
  },
  ".cm-selectionMatch, .cm-searchMatch": { backgroundColor: "color-mix(in srgb, var(--color-warn) 24%, transparent)" },
  ".cm-searchMatch-selected": { backgroundColor: "color-mix(in srgb, var(--color-warn) 48%, transparent)" },
  "&.cm-focused .cm-matchingBracket": { backgroundColor: "color-mix(in srgb, var(--color-ok) 26%, transparent)" },
  "&.cm-focused .cm-nonmatchingBracket": { backgroundColor: "color-mix(in srgb, var(--color-bad) 26%, transparent)" },
  ".cm-foldPlaceholder": { backgroundColor: "var(--color-raised)", borderColor: "var(--color-edge)", color: "var(--color-mute)" },
  ".cm-tooltip": { backgroundColor: "var(--color-raised)", color: "var(--color-fg)", border: "1px solid var(--color-edge)", borderRadius: "10px", overflow: "hidden" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "var(--color-primary)", color: "var(--color-on-primary)" },
  ".cm-panels": { backgroundColor: "var(--color-panel)", color: "var(--color-fg)", borderColor: "var(--color-line)", fontFamily: "var(--font-sans)" },
  ".cm-textfield": { backgroundColor: "var(--color-ink)", border: "1px solid var(--color-edge)", borderRadius: "6px" },
  ".cm-button": { background: "var(--color-raised)", border: "1px solid var(--color-edge)", borderRadius: "6px" },
});

const code = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword, t.modifier], color: "var(--code-keyword)" },
  { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.function(t.propertyName), t.definition(t.function(t.propertyName))], color: "var(--code-function)" },
  { tag: [t.string, t.special(t.string), t.regexp, t.attributeValue], color: "var(--code-string)" },
  { tag: [t.number, t.bool, t.null, t.atom, t.self], color: "var(--code-number)" },
  { tag: [t.typeName, t.className, t.namespace, t.tagName], color: "var(--code-type)" },
  { tag: [t.propertyName, t.attributeName], color: "var(--code-property)" },
  { tag: [t.operator, t.punctuation, t.bracket], color: "var(--code-operator)" },
  { tag: t.comment, color: "var(--code-comment)" },
  { tag: t.invalid, color: "var(--color-bad)" },
]);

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
  text: () => [EditorView.lineWrapping, EditorView.theme({ ".cm-scroller": { fontFamily: "var(--font-sans)" } })],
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
          syntaxHighlighting(code),
          theme,
          EditorState.readOnly.of(readOnly),
          EditorView.contentAttributes.of({ "aria-label": "Code editor. Press Escape, then Tab, to leave." }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) callbacks.current.onChange?.(u.state.doc.toString());
          }),
        ],
      }),
    });
    // A new code size changes every line height, so the editor has to measure again.
    const measure = () => view.requestMeasure();
    addEventListener("view", measure);
    return () => {
      removeEventListener("view", measure);
      view.destroy();
    };
    // The editor owns its document after mounting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={host} className="h-full min-h-0 overflow-hidden code-size" data-testid="editor" />;
}
