// One icon set: 24-unit grid, 1.75 stroke, round ends, 2.5 corner radius, currentColor.
// name: [shapes, what it is for, "now" if the app draws this icon today, "new" if the mockups add it]
const p = (...d) => d.map((v) => `<path d="${v}"/>`).join("");
const slash = "M4 4l16 16";

export const icons = {
  mic: [`<rect x="9" y="3" width="6" height="11" rx="3"/>` + p("M5 11a7 7 0 0 0 14 0M12 18v3"), "Mute microphone", "now"],
  "mic-off": [p("M15 9.500V6a3 3 0 0 0-5.700-1.300M9 9v2a3 3 0 0 0 4.600 2.500M5 11a7 7 0 0 0 11.300 5.500M19 11a7 7 0 0 1-.7 3M12 18v3", slash), "Unmute microphone", "now"],
  camera: [`<rect x="3" y="6" width="12.500" height="12" rx="2.500"/>` + p("M15.500 11 21 8v8l-5.500-3"), "Turn camera off", "now"],
  "camera-off": [p("M10 6h3a2.500 2.500 0 0 1 2.500 2.500V11L21 8v8l-1.500-.8M15.400 16.200A2.500 2.500 0 0 1 13 18H5.500A2.500 2.500 0 0 1 3 15.500v-7c0-1 .6-1.900 1.500-2.300", slash), "Turn camera on", "now"],
  "join-call": [`<rect x="3" y="6" width="12.500" height="12" rx="2.500"/>` + p("M15.500 11 21 8v8l-5.500-3M9.250 9.500v5M6.750 12h5"), "Join call", "new"],
  "leave-call": [p("M3.400 14.300c4.700-5.100 12.500-5.100 17.200 0 .6.700.5 1.700-.2 2.300l-1.400 1.100c-.7.500-1.600.4-2.200-.2l-1.100-1.300c-.4-.5-.5-1.100-.4-1.700-2.100-.7-4.500-.7-6.600 0 .1.600 0 1.200-.4 1.700l-1.100 1.300c-.6.600-1.500.7-2.200.2l-1.400-1.100c-.7-.6-.8-1.600-.2-2.300Z"), "Leave call", "new"],
  sound: [p("M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"), "Turn on sound", "new"],
  move: [p("M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01").replace("<path", `<path stroke-width="2.600"`), "Move the video", "new"],
  run: [p("M7.500 5.700v12.600c0 .8.900 1.300 1.600.9l10-6.300c.6-.4.6-1.300 0-1.700l-10-6.300c-.7-.5-1.600 0-1.600.8Z"), "Run tests", "new"],
  reset: [p("M4.500 5v4.500H9M4.900 9.500A8 8 0 1 1 4 13"), "Reset code", "new"],
  passed: [`<circle cx="12" cy="12" r="8.750"/>` + p("M8 12.300l2.700 2.700L16 9.500"), "Test passed", "new"],
  failed: [`<rect x="3.500" y="3.500" width="17" height="17" rx="3"/>` + p("M9 9l6 6M15 9l-6 6"), "Test failed", "new"],
  "not-run": [`<circle cx="12" cy="12" r="8.750" stroke-dasharray="3 3.100"/>` + p("M9 12h6"), "Test not run", "new"],
  time: [`<circle cx="12" cy="12" r="8.750"/>` + p("M12 7v5l3.200 2"), "Time limit, expiry", "new"],
  alert: [p("M10.300 4.500 3 17.200c-.7 1.300.2 2.800 1.700 2.800h14.600c1.500 0 2.400-1.500 1.700-2.800L13.700 4.500c-.8-1.300-2.600-1.300-3.400 0ZM12 9.500v4M12 16.500h.01"), "Problem message", "new"],
  "no-direct": [`<circle cx="5.500" cy="12" r="2.500"/><circle cx="18.500" cy="12" r="2.500"/>` + p("M8 12h1.500M14.500 12H16M10.700 9.500l2.600 5M13.300 9.500l-2.600 5"), "No direct connection", "new"],
  offline: [p("M3 9.500a14 14 0 0 1 4.500-2.900M12 5.300a14 14 0 0 1 9 4.200M6.300 13a9.300 9.300 0 0 1 4.100-2.400M15.800 11.700c.7.400 1.300.8 1.900 1.300M9.700 16.400a4.300 4.300 0 0 1 4.600 0M12 19.500h.01", slash), "Connection lost", "new"],
  network: [p("M3 9.500a14 14 0 0 1 18 0M6.300 13a9.300 9.300 0 0 1 11.400 0M9.700 16.400a4.300 4.300 0 0 1 4.600 0M12 19.500h.01"), "Test your network", "new"],
  saved: [p("M5 12.500l4.500 4.500L19 7.500"), "Saved, link copied", "new"],
  busy: [p("M12 3.250A8.750 8.750 0 1 1 3.250 12"), "Working (spins)", "new"],
  problem: [p("M6.500 3.500h7L19 9v9a2.500 2.500 0 0 1-2.500 2.500h-10A2.500 2.500 0 0 1 4 18V6a2.500 2.500 0 0 1 2.500-2.500ZM13.500 3.500V9H19M8 13h7M8 16.500h4"), "Problem tab", "new"],
  code: [p("M8.500 7.500 4 12l4.500 4.500M15.500 7.500 20 12l-4.500 4.500"), "Code tab", "new"],
  results: [p("M3.500 7l1.700 1.700L8.500 5.300M3.500 16l1.700 1.700 3.300-3.400M12 7h8.500M12 16h8.500"), "Results tab", "new"],
  chat: [p("M6.500 4.500h11A2.500 2.500 0 0 1 20 7v7a2.500 2.500 0 0 1-2.500 2.500H12L7.500 20v-3.500h-1A2.500 2.500 0 0 1 4 14V7a2.500 2.500 0 0 1 2.500-2.500Z"), "Chat tab", "new"],
  notes: [p("M12 20.500H6.500A2.500 2.500 0 0 1 4 18V6a2.500 2.500 0 0 1 2.500-2.500h8A2.500 2.500 0 0 1 17 6v2.500M8 8h5M8 11.500h3") + `<rect x="14" y="15" width="7" height="5.500" rx="1.500"/>` + p("M15.500 15v-1.300a2 2 0 0 1 4 0V15"), "Private notes tab", "new"],
  send: [p("M12 19.500V5M5.500 11.500 12 5l6.500 6.500"), "Send message", "new"],
  invite: [`<circle cx="10" cy="8" r="4"/>` + p("M3 20c.4-3.700 3.300-6 7-6 1.400 0 2.700.3 3.800.9M18.500 14v6M15.500 17h6"), "Invite", "new"],
  person: [`<circle cx="12" cy="8" r="4"/>` + p("M4.500 20c.5-3.700 3.600-6 7.500-6s7 2.300 7.500 6"), "A person, camera off", "new"],
  room: [p("M4 7.500h8.500M17.500 7.500H20M4 16.500h2.500M11.500 16.500H20") + `<circle cx="15" cy="7.500" r="2.500"/><circle cx="9" cy="16.500" r="2.500"/>`, "Room menu", "new"],
  copy: [`<rect x="8.500" y="8.500" width="12" height="12" rx="2.500"/>` + p("M15.500 8.500V6A2.500 2.500 0 0 0 13 3.500H6A2.500 2.500 0 0 0 3.500 6v7A2.500 2.500 0 0 0 6 15.500h2.500"), "Copy the invite link", "new"],
  link: [p("M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"), "Invite link", "new"],
  plus: [p("M12 5v14M5 12h14"), "Create room", "new"],
  close: [p("M6 6l12 12M18 6 6 18"), "Close", "new"],
  back: [p("M19.500 12H5M11.500 5.500 5 12l6.500 6.500"), "All problems", "new"],
  next: [p("M4.500 12H19M12.500 5.500 19 12l-6.500 6.500"), "Open", "new"],
  down: [p("M6 9.500l6 6 6-6"), "Drop-down field", "new"],
  "sign-in": [p("M13.500 4H17a2.500 2.500 0 0 1 2.500 2.500v11A2.500 2.500 0 0 1 17 20h-3.500M4 12h10.500M10.500 8l4 4-4 4"), "Interviewer sign-in", "new"],
  "sign-out": [p("M10.500 4H7a2.500 2.500 0 0 0-2.500 2.500v11A2.500 2.500 0 0 0 7 20h3.500M9.500 12H20M16 8l4 4-4 4"), "Sign out", "new"],
  sun: [`<circle cx="12" cy="12" r="4"/>` + p("M12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.640 5.640l1.060 1.060M17.300 17.300l1.060 1.060M5.640 18.360l1.060-1.060M17.300 6.700l1.060-1.060"), "Light theme", "new"],
  moon: [p("M20 14.200A8.500 8.500 0 0 1 9.800 4a8.500 8.500 0 1 0 10.200 10.200Z"), "Dark theme", "new"],
  device: [`<rect x="3" y="4.500" width="18" height="12" rx="2.500"/>` + p("M8.500 20h7M12 16.500V20"), "Theme from the device", "new"],
  "text-size": [p("M3 18 7.500 6 12 18M4.500 14h6M14.500 18l3-7.500 3 7.500M15.500 15.500h4"), "Code size", "new"],
  minus: [p("M5 12h14"), "Smaller code", "new"],
  // Problem categories
  algorithms: [`<circle cx="12" cy="5.500" r="2.500"/><circle cx="5.500" cy="18.500" r="2.500"/><circle cx="18.500" cy="18.500" r="2.500"/>` + p("M10.900 7.700 6.600 16.300M13.100 7.700l4.300 8.600"), "Algorithms", "new"],
  debugging: [`<rect x="7.500" y="8.500" width="9" height="11.500" rx="4.500"/>` + p("M9 8.500a3 3 0 0 1 6 0M12 12.500V20M3.500 14.250h4M16.500 14.250h4M4.500 8l3.200 2.300M19.500 8l-3.200 2.300M4.500 20.500l3.300-2.500M19.500 20.500 16.200 18"), "Debugging", "new"],
  practical: [`<rect x="3.500" y="8" width="17" height="11.500" rx="2.500"/>` + p("M8.500 8V6.500A2 2 0 0 1 10.500 4.500h3a2 2 0 0 1 2 2V8M3.500 13h6M14.500 13h6") + `<rect x="9.500" y="11.500" width="5" height="3.500" rx="1"/>`, "Practical JavaScript", "new"],
  sql: [`<ellipse cx="12" cy="6" rx="7.500" ry="2.750"/>` + p("M4.500 6v12c0 1.500 3.400 2.750 7.500 2.750s7.500-1.250 7.500-2.750V6M4.500 12c0 1.500 3.400 2.750 7.500 2.750s7.500-1.250 7.500-2.750"), "SQL", "new"],
  frontend: [`<rect x="3" y="4.500" width="18" height="15" rx="2.500"/>` + p("M3 9h18M6 6.750h.01M8.750 6.750h.01M6.500 12.500h5M6.500 16h3") + `<rect x="14" y="12" width="4" height="4.500" rx="1"/>`, "Frontend", "new"],
  "system-design": [`<rect x="8" y="3.500" width="8" height="5" rx="1.500"/><rect x="3" y="15.500" width="7" height="5" rx="1.500"/><rect x="14" y="15.500" width="7" height="5" rx="1.500"/>` + p("M12 8.500V12M6.500 15.500V13.500A1.500 1.500 0 0 1 8 12h8a1.500 1.500 0 0 1 1.500 1.500v2"), "System design", "new"],
  // Language families: generic marks, not the languages' own logos
  "lang-js": [p("M9 4.500H8A2.500 2.500 0 0 0 5.500 7v2.500c0 1.400-.8 2.500-2 2.500 1.200 0 2 1.100 2 2.500V17A2.500 2.500 0 0 0 8 19.500h1M15 4.500h1A2.500 2.500 0 0 1 18.500 7v2.500c0 1.400.8 2.500 2 2.500-1.200 0-2 1.100-2 2.500V17a2.500 2.500 0 0 1-2.500 2.500h-1"), "JavaScript", "new"],
  "lang-ts": [p("M8 4.500H7A2.500 2.500 0 0 0 4.500 7v2.500C4.500 10.900 4 12 3 12c1 0 1.500 1.100 1.500 2.500V17A2.500 2.500 0 0 0 7 19.500h1M16 4.500h1A2.500 2.500 0 0 1 19.500 7v2.500c0 1.400.5 2.500 1.500 2.500-1 0-1.500 1.100-1.500 2.500V17a2.500 2.500 0 0 1-2.500 2.500h-1") + p("M9 9.500h.01M9 14.500h.01").replace("<path", `<path stroke-width="2.600"`) + p("M12 9.500h3M12 14.500h3"), "TypeScript, with types", "new"],
  "lang-python": [p("M4 5.500h9M8 10h12M8 14h8M12 18.500h7M4 9.500v5"), "Python, by its indented blocks", "new"],
  "lang-sql": [`<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/>` + p("M3.500 9.500h17M3.500 14.500h17M10 9.500v10"), "SQL language, results table", "new"],
  "lang-web": [p("M7.500 7.500 3 12l4.500 4.500M16.500 7.500 21 12l-4.500 4.500M13.750 5.500l-3.500 13"), "HTML, CSS and JS", "new"],
  "lang-text": [p("M4 6h16M4 10h16M4 14h16M4 18h9"), "Written answer", "new"],
  search: [`<circle cx="10.500" cy="10.500" r="6.500"/>` + p("M15.300 15.300 20.500 20.500"), "Search problems", "new"],
  preview: [p("M2.500 12C4.500 8 8 5.500 12 5.500S19.500 8 21.500 12c-2 4-5.500 6.500-9.500 6.500S4.500 16 2.500 12Z") + `<circle cx="12" cy="12" r="3"/>`, "Live preview", "new"],
  answer: [p("M4 20l1-4L16.200 4.800a2 2 0 0 1 2.800 0l.2.200a2 2 0 0 1 0 2.800L8 19ZM14.500 6.500l3 3"), "Written answer tab", "new"],
  box: [`<rect x="4" y="4" width="16" height="16" rx="3.500"/>`, "Prompt not covered yet", "new"],
  "box-done": [`<rect x="4" y="4" width="16" height="16" rx="3.500"/>` + p("M8 12.300l2.700 2.700L16 9.500"), "Prompt covered", "new"],
  "level-1": [`<path fill="currentColor" d="M5 14.500h2.500V19H5z"/>` + p("M10.750 10.500h2.500V19h-2.500zM16.500 6H19v13h-2.500z"), "Easy", "new"],
  "level-2": [`<path fill="currentColor" d="M5 14.500h2.500V19H5zM10.750 10.500h2.500V19h-2.500z"/>` + p("M16.500 6H19v13h-2.500z"), "Medium", "new"],
  "level-3": [`<path fill="currentColor" d="M5 14.500h2.500V19H5zM10.750 10.500h2.500V19h-2.500zM16.500 6H19v13h-2.500z"/>`, "Hard", "new"],
};

const ATTRS = `fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"`;
export const icon = (name, size = 20) => {
  if (!icons[name]) throw new Error(`No icon called ${name}`);
  return `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" ${ATTRS} aria-hidden="true">${icons[name][0]}</svg>`;
};
export const iconFile = (name) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" ${ATTRS}>${icons[name][0]}</svg>\n`;
