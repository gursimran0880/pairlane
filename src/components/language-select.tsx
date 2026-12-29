import { LANGUAGES, languagesOf, type Language, type Problem } from "@/lib/problems/types";
import { Icon, type IconName } from "./icons";
import { Select } from "./select";

const ICON: Record<Language, IconName> = {
  javascript: "lang-js", typescript: "lang-ts", python: "lang-python", sql: "lang-sql", html: "lang-web", text: "lang-text",
};
type Props = { problem: Pick<Problem, "starters">; value: Language; disabled?: boolean; onChange: (language: Language) => void; strip?: boolean };

/** In the top bar on a laptop. A phone has no room there, so it gets a `strip` above the code. */
export function LanguageSelect({ problem, value, disabled, onChange, strip }: Props) {
  const languages = languagesOf(problem);
  const choice = languages.length > 1 ? (
    <span className="relative">
      <Icon name={ICON[value]} className="pointer-events-none absolute inset-y-0 left-3 z-1 my-auto" />
      <Select aria-label="Language" className="w-auto bg-raised! pl-9 font-medium md:min-h-9!" value={value} disabled={disabled}
        onChange={(e) => onChange(e.target.value as Language)}>
        {languages.map((l) => <option key={l} value={l}>{LANGUAGES[l]}</option>)}
      </Select>
    </span>
  ) : (
    <span className="flex items-center gap-1.5 px-1 text-sm whitespace-nowrap text-mute"><Icon name={ICON[value]} />{LANGUAGES[value]}</span>
  );
  return strip
    ? <div className="flex min-h-14 shrink-0 items-center border-b border-line bg-panel px-3.5 lg:hidden">{choice}</div>
    : <div className="flex items-center max-lg:hidden">{choice}</div>;
}
