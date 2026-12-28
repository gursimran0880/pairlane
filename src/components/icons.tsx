const base = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Off = () => <path d="M3 3l18 18" />;

export const MicIcon = ({ off }: { off?: boolean }) => (
  <svg {...base}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />{off && <Off />}</svg>
);
export const CamIcon = ({ off }: { off?: boolean }) => (
  <svg {...base}><rect x="3" y="6" width="12" height="12" rx="2" /><path d="M15 11l6-3v8l-6-3" />{off && <Off />}</svg>
);
export const LeaveIcon = () => (
  <svg {...base}><path d="M4 15c5-5 11-5 16 0l-2 3-4-1.500v-2.500a10 10 0 0 0-4 0V16.500L6 18z" /></svg>
);
