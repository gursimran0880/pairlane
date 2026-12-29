// Copied from design/build/icons.mjs and logo.mjs, where the shapes are drawn.
// One 24-unit grid and one line width. Every icon takes the text colour around it.
const SHAPES = {
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  "mic-off": <><path d="M15 9.5V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5M5 11a7 7 0 0 0 11.3 5.5M19 11a7 7 0 0 1-.7 3M12 18v3" /><path d="M4 4l16 16" /></>,
  camera: <><rect x="3" y="6" width="12.5" height="12" rx="2.5" /><path d="M15.5 11 21 8v8l-5.5-3" /></>,
  "camera-off": <><path d="M10 6h3a2.5 2.5 0 0 1 2.5 2.5V11L21 8v8l-1.5-.8M15.4 16.2A2.5 2.5 0 0 1 13 18H5.5A2.5 2.5 0 0 1 3 15.5v-7c0-1 .6-1.9 1.5-2.3" /><path d="M4 4l16 16" /></>,
  "join-call": <><rect x="3" y="6" width="12.5" height="12" rx="2.5" /><path d="M15.5 11 21 8v8l-5.5-3M9.25 9.5v5M6.75 12h5" /></>,
  "leave-call": <path d="M3.4 14.3c4.7-5.1 12.5-5.1 17.2 0 .6.7.5 1.7-.2 2.3l-1.4 1.1c-.7.5-1.6.4-2.2-.2l-1.1-1.3c-.4-.5-.5-1.1-.4-1.7-2.1-.7-4.5-.7-6.6 0 .1.6 0 1.2-.4 1.7l-1.1 1.3c-.6.6-1.5.7-2.2.2l-1.4-1.1c-.7-.6-.8-1.6-.2-2.3Z" />,
  sound: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />,
  move: <path strokeWidth="2.6" d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />,
  run: <path d="M7.5 5.7v12.6c0 .8.9 1.3 1.6.9l10-6.3c.6-.4.6-1.3 0-1.7l-10-6.3c-.7-.5-1.6 0-1.6.8Z" />,
  reset: <path d="M4.5 5v4.5H9M4.9 9.5A8 8 0 1 1 4 13" />,
  passed: <><circle cx="12" cy="12" r="8.75" /><path d="M8 12.3l2.7 2.7L16 9.5" /></>,
  failed: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  "not-run": <><circle cx="12" cy="12" r="8.75" strokeDasharray="3 3.1" /><path d="M9 12h6" /></>,
  time: <><circle cx="12" cy="12" r="8.75" /><path d="M12 7v5l3.2 2" /></>,
  alert: <path d="M10.3 4.5 3 17.2c-.7 1.3.2 2.8 1.7 2.8h14.6c1.5 0 2.4-1.5 1.7-2.8L13.7 4.5c-.8-1.3-2.6-1.3-3.4 0ZM12 9.5v4M12 16.5h.01" />,
  "no-direct": <><circle cx="5.5" cy="12" r="2.5" /><circle cx="18.5" cy="12" r="2.5" /><path d="M8 12h1.5M14.5 12H16M10.7 9.5l2.6 5M13.3 9.5l-2.6 5" /></>,
  offline: <><path d="M3 9.5a14 14 0 0 1 4.5-2.9M12 5.3a14 14 0 0 1 9 4.2M6.3 13a9.3 9.3 0 0 1 4.1-2.4M15.8 11.7c.7.4 1.3.8 1.9 1.3M9.7 16.4a4.3 4.3 0 0 1 4.6 0M12 19.5h.01" /><path d="M4 4l16 16" /></>,
  network: <path d="M3 9.5a14 14 0 0 1 18 0M6.3 13a9.3 9.3 0 0 1 11.4 0M9.7 16.4a4.3 4.3 0 0 1 4.6 0M12 19.5h.01" />,
  saved: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  busy: <path d="M12 3.25A8.75 8.75 0 1 1 3.25 12" />,
  problem: <path d="M6.5 3.5h7L19 9v9a2.5 2.5 0 0 1-2.5 2.5h-10A2.5 2.5 0 0 1 4 18V6a2.5 2.5 0 0 1 2.5-2.5ZM13.5 3.5V9H19M8 13h7M8 16.5h4" />,
  code: <path d="M8.5 7.5 4 12l4.5 4.5M15.5 7.5 20 12l-4.5 4.5" />,
  results: <path d="M3.5 7l1.7 1.7L8.5 5.3M3.5 16l1.7 1.7 3.3-3.4M12 7h8.5M12 16h8.5" />,
  chat: <path d="M6.5 4.5h11A2.5 2.5 0 0 1 20 7v7a2.5 2.5 0 0 1-2.5 2.5H12L7.5 20v-3.5h-1A2.5 2.5 0 0 1 4 14V7a2.5 2.5 0 0 1 2.5-2.5Z" />,
  notes: <><path d="M12 20.5H6.5A2.5 2.5 0 0 1 4 18V6a2.5 2.5 0 0 1 2.5-2.5h8A2.5 2.5 0 0 1 17 6v2.5M8 8h5M8 11.5h3" /><rect x="14" y="15" width="7" height="5.5" rx="1.5" /><path d="M15.5 15v-1.3a2 2 0 0 1 4 0V15" /></>,
  send: <path d="M12 19.5V5M5.5 11.5 12 5l6.5 6.5" />,
  invite: <><circle cx="10" cy="8" r="4" /><path d="M3 20c.4-3.7 3.3-6 7-6 1.4 0 2.7.3 3.8.9M18.5 14v6M15.5 17h6" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.5-3.7 3.6-6 7.5-6s7 2.3 7.5 6" /></>,
  room: <><path d="M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20" /><circle cx="15" cy="7.5" r="2.5" /><circle cx="9" cy="16.5" r="2.5" /></>,
  copy: <><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" /><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" /></>,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="M19.5 12H5M11.5 5.5 5 12l6.5 6.5" />,
  next: <path d="M4.5 12H19M12.5 5.5 19 12l-6.5 6.5" />,
  down: <path d="M6 9.5l6 6 6-6" />,
  "sign-in": <path d="M13.5 4H17a2.5 2.5 0 0 1 2.5 2.5v11A2.5 2.5 0 0 1 17 20h-3.5M4 12h10.5M10.5 8l4 4-4 4" />,
  "sign-out": <path d="M10.5 4H7a2.5 2.5 0 0 0-2.5 2.5v11A2.5 2.5 0 0 0 7 20h3.5M9.5 12H20M16 8l4 4-4 4" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.64 5.64l1.06 1.06M17.3 17.3l1.06 1.06M5.64 18.36l1.06-1.06M17.3 6.7l1.06-1.06" /></>,
  moon: <path d="M20 14.2A8.5 8.5 0 0 1 9.8 4a8.5 8.5 0 1 0 10.2 10.2Z" />,
  device: <><rect x="3" y="4.5" width="18" height="12" rx="2.5" /><path d="M8.5 20h7M12 16.5V20" /></>,
  "text-size": <path d="M3 18 7.5 6 12 18M4.5 14h6M14.5 18l3-7.5 3 7.5M15.5 15.5h4" />,
  minus: <path d="M5 12h14" />,
  algorithms: <><circle cx="12" cy="5.5" r="2.5" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /><path d="M10.9 7.7 6.6 16.3M13.1 7.7l4.3 8.6" /></>,
  debugging: <><rect x="7.5" y="8.5" width="9" height="11.5" rx="4.5" /><path d="M9 8.5a3 3 0 0 1 6 0M12 12.5V20M3.5 14.25h4M16.5 14.25h4M4.5 8l3.2 2.3M19.5 8l-3.2 2.3M4.5 20.5l3.3-2.5M19.5 20.5 16.2 18" /></>,
  practical: <><rect x="3.5" y="8" width="17" height="11.5" rx="2.5" /><path d="M8.5 8V6.5A2 2 0 0 1 10.5 4.5h3a2 2 0 0 1 2 2V8M3.5 13h6M14.5 13h6" /><rect x="9.5" y="11.5" width="5" height="3.5" rx="1" /></>,
  sql: <><ellipse cx="12" cy="6" rx="7.5" ry="2.75" /><path d="M4.5 6v12c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75V6M4.5 12c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75" /></>,
  frontend: <><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><path d="M3 9h18M6 6.75h.01M8.75 6.75h.01M6.5 12.5h5M6.5 16h3" /><rect x="14" y="12" width="4" height="4.5" rx="1" /></>,
  "system-design": <><rect x="8" y="3.5" width="8" height="5" rx="1.5" /><rect x="3" y="15.5" width="7" height="5" rx="1.5" /><rect x="14" y="15.5" width="7" height="5" rx="1.5" /><path d="M12 8.5V12M6.5 15.5V13.5A1.5 1.5 0 0 1 8 12h8a1.5 1.5 0 0 1 1.5 1.5v2" /></>,
  "lang-js": <path d="M9 4.5H8A2.5 2.5 0 0 0 5.5 7v2.5c0 1.4-.8 2.5-2 2.5 1.2 0 2 1.1 2 2.5V17A2.5 2.5 0 0 0 8 19.5h1M15 4.5h1A2.5 2.5 0 0 1 18.5 7v2.5c0 1.4.8 2.5 2 2.5-1.2 0-2 1.1-2 2.5V17a2.5 2.5 0 0 1-2.5 2.5h-1" />,
  "lang-ts": <><path d="M8 4.5H7A2.5 2.5 0 0 0 4.5 7v2.5C4.5 10.9 4 12 3 12c1 0 1.5 1.1 1.5 2.5V17A2.5 2.5 0 0 0 7 19.5h1M16 4.5h1A2.5 2.5 0 0 1 19.5 7v2.5c0 1.4.5 2.5 1.5 2.5-1 0-1.5 1.1-1.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5h-1" /><path strokeWidth="2.6" d="M9 9.5h.01M9 14.5h.01" /><path d="M12 9.5h3M12 14.5h3" /></>,
  "lang-python": <path d="M4 5.5h9M8 10h12M8 14h8M12 18.5h7M4 9.5v5" />,
  "lang-sql": <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M3.5 9.5h17M3.5 14.5h17M10 9.5v10" /></>,
  "lang-web": <path d="M7.5 7.5 3 12l4.5 4.5M16.5 7.5 21 12l-4.5 4.5M13.75 5.5l-3.5 13" />,
  "lang-text": <path d="M4 6h16M4 10h16M4 14h16M4 18h9" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.3 15.3 20.5 20.5" /></>,
  preview: <><path d="M2.5 12C4.5 8 8 5.5 12 5.5S19.5 8 21.5 12c-2 4-5.5 6.5-9.5 6.5S4.5 16 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>,
  answer: <path d="M4 20l1-4L16.2 4.8a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8 19ZM14.5 6.5l3 3" />,
  box: <rect x="4" y="4" width="16" height="16" rx="3.5" />,
  "box-done": <><rect x="4" y="4" width="16" height="16" rx="3.5" /><path d="M8 12.3l2.7 2.7L16 9.5" /></>,
  "level-1": <><path fill="currentColor" d="M5 14.5h2.5V19H5z" /><path d="M10.75 10.5h2.5V19h-2.5zM16.5 6H19v13h-2.5z" /></>,
  "level-2": <><path fill="currentColor" d="M5 14.5h2.5V19H5zM10.75 10.5h2.5V19h-2.5z" /><path d="M16.5 6H19v13h-2.5z" /></>,
  "level-3": <path fill="currentColor" d="M5 14.5h2.5V19H5zM10.75 10.5h2.5V19h-2.5zM16.5 6H19v13h-2.5z" />,
};

export type IconName = keyof typeof SHAPES;

export function Icon({ name, size = 18, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      className={`shrink-0 ${name === "busy" ? "animate-spin" : ""} ${className}`} aria-hidden>{SHAPES[name]}</svg>
  );
}

const LEVELS: Record<string, IconName> = { Easy: "level-1", Medium: "level-2", Hard: "level-3" };

/** Bars, not colours: green and red only ever mean a result or a problem. */
export function Level({ difficulty, className = "" }: { difficulty: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm text-mute ${className}`}>
      {LEVELS[difficulty] && <Icon name={LEVELS[difficulty]} />}{difficulty}
    </span>
  );
}

const CURSOR = "M1 2.6A1.6 1.6 0 0 1 2.6 1H8.4A1.6 1.6 0 0 1 10 2.6V5.4A1.6 1.6 0 0 1 8.4 7H4.6A0.6 0.6 0 0 0 4 7.6V13.5A1.5 1.5 0 0 1 1 13.5Z";
const Cursors = () => <><path className="fill-mark-a" d={CURSOR} /><path className="fill-mark-b" transform="rotate(180 8 8)" d={CURSOR} /></>;

export function Mark({ size = 24 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 16 16" className="shrink-0" aria-hidden><Cursors /></svg>;
}

export function Lockup({ height = 26 }: { height?: number }) {
  return (
    <svg height={height} viewBox="0 0 64.06 16" role="img" aria-label="Pairlane">
      <Cursors />
      <path fill="currentColor" transform="translate(19.6 12.45) scale(0.0128)" d="M199 0L83 0L83-700L330-700Q402-700 457-671Q512-642 543-590Q574-539 574-471Q574-405 545-353Q516-301 465-271Q413-242 345-242L199-242L199 0M199-594L199-349L343-349Q393-349 425-383Q457-417 457-471Q457-526 421-560Q385-594 328-594M785 12Q695 12 646-28Q596-68 596-141Q596-219 649-260Q701-301 795-301L922-301Q916-356 891-385Q866-414 817-414Q781-414 754-399Q727-384 708-352L610-388Q626-421 653-449Q679-478 720-495Q760-512 817-512Q890-512 939-483Q988-455 1012-402Q1035-349 1035-274L1032 0L929 0L926-61Q906-26 871-7Q835 12 785 12M799-82Q836-82 865-98Q893-115 909-143Q924-171 924-205L924-215L831-215Q764-215 737-196Q710-178 710-144Q710-115 734-98Q757-82 799-82M1244 0L1133 0L1133-500L1244-500L1244 0M1189-595Q1162-595 1143-614Q1123-634 1123-661Q1123-688 1143-707Q1162-726 1189-726Q1216-726 1236-707Q1255-688 1255-661Q1255-634 1236-614Q1216-595 1189-595M1466 0L1354 0L1354-500L1466-500L1466-409Q1496-456 1544-479Q1592-502 1643-502L1643-395Q1597-395 1557-382Q1516-370 1491-342Q1466-314 1466-268M1807 0L1695 0L1695-700L1807-700M2070 12Q1980 12 1931-28Q1881-68 1881-141Q1881-219 1934-260Q1986-301 2080-301L2207-301Q2201-356 2176-385Q2151-414 2102-414Q2066-414 2039-399Q2012-384 1993-352L1895-388Q1911-421 1938-449Q1964-478 2005-495Q2045-512 2102-512Q2175-512 2224-483Q2273-455 2297-402Q2320-349 2320-274L2317 0L2214 0L2211-61Q2191-26 2156-7Q2120 12 2070 12M2084-82Q2121-82 2150-98Q2178-115 2194-143Q2209-171 2209-205L2209-215L2116-215Q2049-215 2022-196Q1995-178 1995-144Q1995-115 2019-98Q2042-82 2084-82M2523 0L2411 0L2411-500L2516-500L2521-429Q2545-469 2584-490Q2622-512 2672-512Q2732-512 2775-488Q2817-464 2840-413Q2862-363 2862-282L2862 0L2750 0L2750-256Q2750-316 2737-348Q2723-381 2699-394Q2674-407 2641-407Q2585-408 2554-370Q2523-332 2523-261M3176 12Q3103 12 3047-21Q2990-55 2958-114Q2925-173 2925-250Q2925-327 2958-386Q2991-445 3049-478Q3106-512 3180-512Q3247-512 3301-477Q3355-443 3387-378Q3418-313 3418-223L3041-223Q3046-160 3088-124Q3129-88 3186-88Q3232-88 3262-108Q3292-129 3309-162L3408-120Q3387-80 3355-50Q3322-20 3278-4Q3233 12 3176 12M3048-309L3297-309Q3294-345 3276-368Q3258-392 3232-404Q3206-416 3177-416Q3149-416 3121-404Q3092-393 3072-369Q3052-345 3048-309" />
    </svg>
  );
}
