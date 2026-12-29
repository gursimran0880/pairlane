import { Icon } from "@/components/icons";

// A picture of the room for the home page, built from its real colours. The
// result shown is what the tests report for exactly this code.
const CODE = [
  "k:function f:twoSum(nums, target) {",
  "  k:const seen o:= k:new t:Map();",
  "  nums.f:forEach((n, i) o:=> seen.f:set(n, i));",
  "",
  "  k:for (k:let i o:= n:0; i o:< nums.p:length; io:++) {|Sam",
  "    k:const j o:= seen.f:get(target o:- nums[i]);",
  "    k:if (j o:!== n:undefined) k:return [i, j];",
  "  }",
  "}",
];
const NAMES: Record<string, string> = { k: "keyword", f: "function", o: "operator", t: "type", n: "number", p: "property" };

function Line({ text }: { text: string }) {
  const [code, peer] = text.split("|");
  return (
    <>
      {code.split(/([kfotnp]:[^\s(.;)]+)/).map((part, i) => i % 2
        ? <span key={i} style={{ color: `var(--code-${NAMES[part[0]]})` }}>{part.slice(2)}</span>
        : part)}
      {peer && (
        <span className="relative inline-block h-[1.2em] w-0.5 bg-candidate align-text-bottom">
          <b className="absolute bottom-full left-0 rounded-[6px] rounded-bl-none bg-candidate px-1.5 py-0.5 font-sans text-xs leading-tight font-semibold text-on-person">{peer}</b>
        </span>
      )}
    </>
  );
}

/** Drawn, so no real person is shown. */
const Portrait = ({ wall, light, shirt, skin, children }: { wall: string; light: string; shirt: string; skin: string; children: React.ReactNode }) => (
  <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="block size-full">
    <rect width="160" height="90" fill={wall} /><path d="M0 0h52L18 90H0Z" fill={light} opacity=".55" /><rect x="118" y="14" width="30" height="22" rx="2" fill={light} opacity=".5" />
    <path d="M36 90c2-18 18-25 44-25s42 7 44 25Z" fill={shirt} /><path d="M71 52h18v14c0 6-18 6-18 0Z" fill={skin} /><path d="M71 57c5 5 13 5 18 0v5c-5 4-13 4-18 0Z" fill="#1c1917" opacity=".18" />
    <ellipse cx="80" cy="40" rx="15.5" ry="18.5" fill={skin} />{children}
  </svg>
);

export function Peek() {
  return (
    <div className="dark relative text-sm text-fg max-lg:ml-5 max-lg:pb-44 md:max-lg:ml-14" aria-hidden>
      <div className="overflow-hidden rounded-panel bg-ink shadow-float ring-1 ring-line max-lg:rounded-r-none light:ring-0">
        <div className="overflow-hidden pt-5.5 pb-3.5 font-mono leading-[1.65] whitespace-pre">
          {CODE.map((text, i) => (
            <div key={i} className={i === 6 ? "bg-fg/6" : ""}>
              <span className={`mr-4 inline-block w-8 text-right ${i === 6 ? "text-mute" : "text-edge"}`}>{i + 1}</span><Line text={text} />
            </div>
          ))}
        </div>
        <p className="flex min-h-16 flex-wrap items-center gap-x-2 border-t border-line bg-panel px-5">
          <span className="flex items-center gap-2 font-semibold text-bad"><Icon name="failed" />3 of 4 tests passed</span><span className="text-mute">· run by Sam</span>
        </p>
      </div>
      <div className="tile absolute right-5 bottom-3 w-50 overflow-hidden lg:-right-6 lg:-bottom-21 lg:w-64">
        <div className="relative aspect-video">
          <Portrait wall="#7a675c" light="#c3a392" shirt="#e6d8c8" skin="#c79c88"><path d="M63.5 40c-2-17 7-24 17-24s18 7 16 24c-2-8-5-12-9-13-7 2-16 1-19-1-3 3-4 8-5 14Z" fill="#2b2724" /></Portrait>
          <span className="absolute bottom-1.5 left-1.5 rounded-[6px] bg-ink/82 px-2 py-0.5 text-xs font-medium">Sam</span>
          <span className="absolute right-1.5 bottom-1.5 aspect-video w-[26%] overflow-hidden rounded-[6px] ring-1 ring-ink">
            <Portrait wall="#54483f" light="#8f7769" shirt="#a9c7d8" skin="#d9b49f"><path d="M61 56c-4-24 2-41 19-41s23 17 19 41c-3-4-5-10-5-19-4-2-8-6-10-10-3 6-10 10-18 11 0 8-2 14-5 18Z" fill="#5b3f33" /></Portrait>
          </span>
        </div>
        <div className="flex gap-1.5 p-1.5">
          <span className="btn btn-square"><Icon name="mic" /></span><span className="btn btn-square"><Icon name="camera" /></span>
          <span className="btn btn-danger ml-auto max-lg:px-2.5"><Icon name="leave-call" /><span className="max-lg:hidden">Leave</span></span>
        </div>
      </div>
    </div>
  );
}
