"use client";

import { useMemo } from "react";
import * as Y from "yjs";
import { yCollab, yUndoManagerKeymap } from "y-codemirror.next";
import { EditorState, Prec } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { MAX_CODE, type RoomSession } from "@/lib/session";
import { CodeEditor } from "../code-editor";

const cursors = EditorView.theme({
  ".cm-ySelectionInfo": { opacity: "1", fontFamily: "var(--font-sans)", fontSize: "11px", padding: "1px 5px", borderRadius: "3px", color: "#0f1216", top: "-1.45em" },
  ".cm-ySelectionCaretDot": { display: "none" },
  ".cm-line:first-of-type .cm-ySelectionInfo": { top: "1.35em" },
});

export function SharedEditor({ session, readOnly }: { session: RoomSession; readOnly: boolean }) {
  const { doc, extensions } = useMemo(() => {
    const text = session.text();
    return {
      doc: text.toString(),
      extensions: [
        // Undo only my own edits, never the other person's.
        Prec.high(keymap.of(yUndoManagerKeymap)),
        yCollab(text, session.awareness, { undoManager: new Y.UndoManager(text) }),
        cursors,
        EditorState.changeFilter.of((tr) => !tr.isUserEvent("input") || tr.newDoc.length <= MAX_CODE),
      ],
    };
  }, [session]);
  return <CodeEditor initialDoc={doc} extensions={extensions} readOnly={readOnly} onRun={() => void session.run()} />;
}
