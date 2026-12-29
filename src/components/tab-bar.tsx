import { Icon, type IconName } from "./icons";

const LABEL = { problem: "Problem", code: "Code", results: "Results", chat: "Chat", notes: "Notes" } satisfies Partial<Record<IconName, string>>;
export type Tab = keyof typeof LABEL;

/** A phone shows one panel at a time. */
export function TabBar({ tabs, tab, onChange, unread = 0 }: { tabs: Tab[]; tab: Tab; onChange: (tab: Tab) => void; unread?: number }) {
  return (
    <nav aria-label="Panels" className="flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
      {tabs.map((t) => (
        <button key={t} aria-current={tab === t ? "page" : undefined} onClick={() => onChange(t)}
          className={`relative flex h-15 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-t-2 text-xs font-medium ${tab === t ? "border-accent" : "border-transparent text-mute"}`}>
          <Icon name={t} size={20} />{LABEL[t]}
          {t === "chat" && unread > 0 && <span className="absolute top-1 left-[calc(50%+6px)] min-w-4.5 rounded-full bg-accent px-1 text-center font-semibold text-ink">{unread}</span>}
        </button>
      ))}
    </nav>
  );
}
