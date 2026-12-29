import { useSyncExternalStore } from "react";
import { SIZES } from "./view-script";

/** How this browser shows the site. Never shared with the other person in a room. */
export type Theme = "system" | "light" | "dark";

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage can be turned off
  }
};

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
  dispatchEvent(new Event("view"));
}

export const setTheme = (theme: Theme) => save("theme", theme);
export const setCodeSize = (size: number) => save("code-size", String(size));

const subscribe = (changed: () => void) => {
  const events = ["view", "storage", "resize"];
  for (const name of events) addEventListener(name, changed);
  return () => {
    for (const name of events) removeEventListener(name, changed);
  };
};

const theme = (): Theme => {
  const saved = read("theme");
  return saved === "light" || saved === "dark" ? saved : "system";
};
const codeSize = () => {
  const saved = Number(read("code-size"));
  if (saved >= SIZES.min && saved <= SIZES.max) return saved;
  return matchMedia("(min-width: 48rem)").matches ? 14 : 16;
};

export const useTheme = () => useSyncExternalStore(subscribe, theme, () => "system" as Theme);
export const useCodeSize = () => useSyncExternalStore(subscribe, codeSize, () => 14);
