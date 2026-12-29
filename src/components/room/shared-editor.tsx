"use client";

import { useMemo } from "react";
import * as Y from "yjs";
import { yCollab, yUndoManagerKeymap } from "y-codemirror.next";
import { EditorState, Prec } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { MAX_CODE, type RoomSession } from "@/lib/session";
import { CodeEditor } from "../code-editor";

const cursors = EditorView.theme({
  // The name shows when the cursor moves, then fades so it does not cover code.
  ".cm-ySelectionInfo": { opacity: "1", animation: "name-fade 2.5s ease-in forwards", fontFamily: "var(--font-sans)", fontSize: "12px", fontWeight: "600", lineHeight: "1.25", padding: "2px 7px", borderRadius: "6px 6px 6px 0", color: "var(--on-person)", top: "-1.55em" },
  ".cm-ySelectionCaretDot": { display: "none" },
  ".cm-line:first-of-type .cm-ySelectionInfo": { top: "1.75em", borderRadius: "0 6px 6px 6px" },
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
  return <CodeEditor language={session.state.room!.language} tables={session.state.room!.problem.setup} initialDoc={doc} extensions={extensions} readOnly={readOnly} onRun={() => void session.run()} />;
}
