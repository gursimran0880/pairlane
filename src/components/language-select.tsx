import { LANGUAGES, languagesOf, type Language, type Problem } from "@/lib/problems/types";

type Props = { problem: Pick<Problem, "starters">; value: Language; disabled?: boolean; onChange: (language: Language) => void };

/** The strip above the editor. */
export function LanguageBar({ problem, value, disabled, onChange }: Props) {
  const languages = languagesOf(problem);
  return (
    <div className="flex h-11 shrink-0 items-center border-b border-line bg-panel px-3 text-sm">
      {languages.length > 1 && !disabled ? (
        <label className="flex items-center gap-2 text-mute">
          Language
          <select className="min-h-9 rounded-md border border-line bg-raised px-2 text-base text-fg sm:text-sm" value={value}
            onChange={(e) => onChange(e.target.value as Language)}>
            {languages.map((l) => <option key={l} value={l}>{LANGUAGES[l]}</option>)}
          </select>
        </label>
      ) : (
        <span className="text-mute">{LANGUAGES[value]}</span>
      )}
    </div>
  );
}
