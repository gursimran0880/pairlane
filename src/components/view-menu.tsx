"use client";

import { useEffect, useRef, useState } from "react";
import { setCodeSize, setTheme, useCodeSize, useTheme, type Theme } from "@/lib/view";
import { SIZES } from "@/lib/view-script";
import { Icon, type IconName } from "./icons";

const THEMES: [Theme, string, IconName][] = [["system", "System", "device"], ["light", "Light", "sun"], ["dark", "Dark", "moon"]];

/** The choices themselves. Also shown inside the room menu, where a phone has space for them. */
export function ViewSettings({ size = false }: { size?: boolean }) {
  const theme = useTheme();
  const code = useCodeSize();
  return (
    <div className="text-sm">
      <fieldset>
        <legend className="pb-2 font-semibold">Theme</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-edge p-[3px]">
          {THEMES.map(([value, label, icon]) => (
            <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)}
              className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg md:min-h-[34px] ${theme === value ? "bg-primary font-semibold text-on-primary" : "font-medium text-mute hover:text-fg"}`}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </div>
      </fieldset>
      {size && (
        <div className="mt-3.5 flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold"><Icon name="text-size" />Code size</span>
          <span className="flex items-center gap-2">
            <button type="button" className="btn btn-square" aria-label="Smaller code" disabled={code <= SIZES.min} onClick={() => setCodeSize(code - 1)}><Icon name="minus" /></button>
            <output className="min-w-7 text-center font-semibold tabular-nums">{code}</output>
            <button type="button" className="btn btn-square" aria-label="Larger code" disabled={code >= SIZES.max} onClick={() => setCodeSize(code + 1)}><Icon name="plus" /></button>
          </span>
        </div>
      )}
      <p className="mt-3 text-[13px] text-mute">Only changes your screen.</p>
    </div>
  );
}

export function ViewMenu({ size = false, className = "" }: { size?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const label = size ? "Theme and code size" : "Theme";

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={box} className={`relative ${className}`}>
      <button type="button" className="btn btn-square" aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="moon" className="light:hidden" /><Icon name="sun" className="hidden light:block" />
      </button>
      {open && (
        <div role="dialog" aria-label={label} className="absolute top-[calc(100%+8px)] right-0 z-40 w-[296px] rounded-panel border border-line bg-panel p-3.5 shadow-float">
          <ViewSettings size={size} />
        </div>
      )}
    </div>
  );
}
