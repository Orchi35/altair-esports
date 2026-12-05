const base = {
  width:24,
  height:24,
  viewBox:"0 0 24 24",
  fill:"none",
  stroke:"currentColor",
  strokeWidth:1.6,
  strokeLinecap:"round",
  strokeLinejoin:"round",
  "aria-hidden":"true",
  focusable:"false",
};

export function HomeIcon() {
  return <svg {...base}><path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/></svg>;
}

export function MatchesIcon() {
  return <svg {...base}><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/></svg>;
}

export function SquadIcon() {
  return <svg {...base}><circle cx="9" cy="9" r="3"/><path d="M3.5 19c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="17" cy="10" r="2.2"/><path d="M16.5 14.6c2 .1 3.5 1.3 4 3.9"/></svg>;
}

export function PlayIcon() {
  return <svg {...base}><circle cx="12" cy="12" r="8.5"/><path d="m10 8.5 6 3.5-6 3.5z"/></svg>;
}

export function ClubIcon() {
  return <svg {...base}><path d="M12 3.5 5 6v5.5c0 4.2 2.8 7.4 7 9 4.2-1.6 7-4.8 7-9V6z"/><path d="m12 8.5.9 2.1 2.2.2-1.7 1.5.5 2.2-1.9-1.2-1.9 1.2.5-2.2-1.7-1.5 2.2-.2z"/></svg>;
}

export function BackIcon() {
  return <svg {...base}><path d="m14.5 5.5-6.5 6.5 6.5 6.5"/></svg>;
}
