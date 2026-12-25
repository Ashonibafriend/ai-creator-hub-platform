// Inline SVG icons (UI UX Pro Max: vector icons, no emoji as UI icons).
// One family: 24px grid, 1.8 stroke, round caps — decorative beside text,
// so aria-hidden; controls carrying them keep their own accessible name.
type P = { size?: number; className?: string };
function base({ size = 20, className }: P, children: React.ReactNode, filled = false) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth={filled ? 0 : 1.8} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" className={className} style={{ flex: "0 0 auto", verticalAlign: "-4px" }}>
      {children}
    </svg>
  );
}
export const IconLock = (p: P) => base(p, <><rect x="4.5" y="10.5" width="15" height="9.5" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /><circle cx="12" cy="15.2" r="1.4" fill="currentColor" stroke="none" /></>);
export const IconCheck = (p: P) => base(p, <path d="M4.5 12.5l5 5L19.5 7" />);
export const IconCheckCircle = (p: P) => base(p, <><circle cx="12" cy="12" r="9" /><path d="M8.2 12.4l2.6 2.6 5-5.4" /></>);
export const IconCircle = (p: P) => base(p, <circle cx="12" cy="12" r="8.5" />);
export const IconHeart = ({ filled = false, ...p }: P & { filled?: boolean }) =>
  base(p, <path d="M12 20.2S3.8 15.4 3.8 9.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.2 2.6c0 5.8-8.2 10.6-8.2 10.6z" />, filled);
export const IconDashboard = (p: P) => base(p, <><rect x="4" y="4" width="7" height="7" rx="1.6" /><rect x="13" y="4" width="7" height="7" rx="1.6" /><rect x="4" y="13" width="7" height="7" rx="1.6" /><rect x="13" y="13" width="7" height="7" rx="1.6" /></>);
export const IconBook = (p: P) => base(p, <><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.7A1.7 1.7 0 0 0 5 19.7z" /><path d="M5 19.5A1.5 1.5 0 0 1 6.5 18H19v3H6.5A1.5 1.5 0 0 1 5 19.5z" /></>);
export const IconFolder = (p: P) => base(p, <path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4l2 2.5h8A1.5 1.5 0 0 1 20.5 9v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z" />);
export const IconUsers = (p: P) => base(p, <><circle cx="9" cy="8.5" r="3.5" /><path d="M3 20c.6-3.2 3-5 6-5s5.4 1.8 6 5" /><path d="M15.5 5.4a3.5 3.5 0 0 1 0 6.2M17.8 15.3c1.7.7 2.9 2.3 3.2 4.7" /></>);
export const IconUser = (p: P) => base(p, <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-3.8 3.8-5.7 7.5-5.7s6.7 1.9 7.5 5.7" /></>);
export const IconAlert = (p: P) => base(p, <><path d="M12 4L2.8 20h18.4z" /><path d="M12 10v4.2" /><circle cx="12" cy="17.2" r="0.6" fill="currentColor" /></>);
export const IconChart = (p: P) => base(p, <><path d="M4 4v16h16" /><path d="M8.5 16v-5M12.5 16V8M16.5 16v-8" /></>);
export const IconPlay = (p: P) => base(p, <><circle cx="12" cy="12" r="9" /><path d="M10 8.5l6 3.5-6 3.5z" fill="currentColor" stroke="none" /></>);
export const IconCard = (p: P) => base(p, <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 10h18" /></>);
export const IconSettings = (p: P) => base(p, <><circle cx="12" cy="12" r="3.2" /><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M18 6l-2.1 2.1M8.1 15.9L6 18" /></>);

export const IconAward = (p: P) => base(p, <><circle cx="12" cy="9" r="5.5" /><path d="M8.8 13.5L7 21l5-2.6L17 21l-1.8-7.5" /><path d="M9.8 9l1.6 1.6 3-3.2" /></>);
export const IconSend = (p: P) => base(p, <><path d="M21 3L10.5 13.5" /><path d="M21 3l-6.8 18-3.7-7.5L3 9.8z" /></>);
export const IconDownload = (p: P) => base(p, <><path d="M12 4v11M7.5 11L12 15.5 16.5 11" /><path d="M4.5 20h15" /></>);
export const IconShare = (p: P) => base(p, <><circle cx="6" cy="12" r="2.6" /><circle cx="17.5" cy="5.5" r="2.6" /><circle cx="17.5" cy="18.5" r="2.6" /><path d="M8.3 10.8l6.9-4M8.3 13.2l6.9 4" /></>);
export const IconNote = (p: P) => base(p, <><path d="M6 3.5h9L19 7.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15.5A1 1 0 0 1 6 3.5z" /><path d="M8.5 12h7M8.5 16h5" /></>);
export const IconTarget = (p: P) => base(p, <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.8" /><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" /></>);
export const IconClock = (p: P) => base(p, <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>);
export const IconCalendar = (p: P) => base(p, <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>);
export const IconArrowLeft = (p: P) => base(p, <><path d="M20 12H4.5M10 6l-6 6 6 6" /></>);
export const IconExpand = (p: P) => base(p, <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />);
export const IconChevronRight = (p: P) => base(p, <path d="M9 5l7 7-7 7" />);

export const IconMegaphone = (p: P) => base(p, <><path d="M4 10v4h3l9 5V5L7 10H4z" /><path d="M7 14v5a2 2 0 0 0 4 0v-3.4M18.5 9.5a4 4 0 0 1 0 5" /></>);
export const IconTag = (p: P) => base(p, <><path d="M4 4h7l9 9-7 7-9-9z" /><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none" /></>);
export const IconSearch = (p: P) => base(p, <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></>);
export const IconX = (p: P) => base(p, <path d="M6 6l12 12M18 6L6 18" />);
export const IconEye = (p: P) => base(p, <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/></>);
export const IconEyeOff = (p: P) => base(p, <><path d="M4 4l16 16"/><path d="M9.9 6.2A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17.6 17.6 0 0 1-3.3 3.7M6.6 8A16.9 16.9 0 0 0 2.5 12S6 18 12 18c1.2 0 2.3-.2 3.3-.7"/><path d="M9.9 9.9a3.2 3.2 0 0 0 4.2 4.2"/></>);
export const IconMenu = (p: P) => base(p, <><path d="M4 7h16M4 12h16M4 17h16" /></>);
export const IconList = (p: P) => base(p, <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" /></>);
export const IconHome = (p: P) => base(p, <><path d="M4 11l8-7 8 7" /><path d="M6 9.5V20h12V9.5" /><path d="M10 20v-5h4v5" /></>);
export const IconSparkle = (p: P) => base(p, <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" /></>);
export const IconGradCap = (p: P) => base(p, <><path d="M2.5 9.5L12 5l9.5 4.5L12 14z" /><path d="M6.5 11.5V16c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.5" /><path d="M21.5 9.5V15" /></>);
export const IconShield = (p: P) => base(p, <><path d="M12 3l7 2.5V11c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V5.5z" /><path d="M9 11.5l2.2 2.2L15.5 9.4" /></>);
