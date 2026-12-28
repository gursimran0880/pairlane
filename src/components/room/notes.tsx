"use client";

import { useEffect, useRef, useState } from "react";
import { getNotes, saveNotes } from "@/lib/room-api";

/** Rendered only for the interviewer. The database enforces the same rule. */
export function Notes({ roomId }: { roomId: string }) {
  const [text, setText] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsaved = useRef<string | null>(null);

  useEffect(() => {
    let live = true;
    getNotes(roomId).then((t) => live && setText(t), () => live && setStatus("Could not load notes. Reload to try again."));
    return () => {
      live = false;
      if (timer.current) clearTimeout(timer.current);
      if (unsaved.current !== null) void saveNotes(roomId, unsaved.current).catch(() => {});
    };
  }, [roomId]);

  const save = async () => {
    const body = unsaved.current;
    if (body === null) return;
    try {
      await saveNotes(roomId, body);
      if (unsaved.current === body) {
        unsaved.current = null;
        setStatus("Saved");
      }
    } catch {
      setStatus("Not saved. Trying again…");
      timer.current = setTimeout(save, 4000);
    }
  };

  return (
    <div className="flex h-full min-h-60 flex-col p-4">
      <label htmlFor="notes" className="text-sm font-medium">Private notes</label>
      <p id="notes-help" className="text-xs text-mute">Only you can read these. The candidate cannot.</p>
      <textarea id="notes" aria-describedby="notes-help" className="field mt-3 flex-1 resize-none py-2" maxLength={20000}
        disabled={text === null} value={text ?? ""}
        onChange={(e) => {
          setText(e.target.value);
          unsaved.current = e.target.value;
          setStatus("Saving…");
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(save, 800);
        }} />
      <p role="status" className="mt-1 h-4 text-xs text-mute">{status}</p>
    </div>
  );
}
