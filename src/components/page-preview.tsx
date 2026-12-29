"use client";

import { useEffect, useRef } from "react";
import { openPage } from "@/lib/runner";

/** Shows a frontend answer. Give it a new `key` for every run. */
export function PagePreview({ page }: { page: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    void openPage(frame.current!, page);
  }, [page]);
  return <iframe ref={frame} title="Preview of the page" className="h-72 w-full rounded-control border border-line bg-white lg:h-auto lg:min-h-40 lg:flex-1" />;
}
