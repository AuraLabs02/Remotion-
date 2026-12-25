// YouTube dark theme, read from the live channel page (Dec 2026).
export const YT = {
  page: '#0f0f0f',
  text: '#f1f1f1',
  text2: '#aaaaaa',
  ink: '#0f0f0f',
  link: '#3ea6ff',
  tonal: 'rgba(255,255,255,0.1)',
  line: 'rgba(255,255,255,0.2)',
  searchLine: '#303030',
  searchBg: '#121212',
  searchBtn: '#222222',
  font: "'Roboto', Arial, sans-serif",
};

// Cloud Codes brand orange, sampled from the channel logo.
export const ORANGE = '#f04304';
/** Pressed buttons: a step hotter than the backdrop. */
export const HOT: [string, string] = ['#ff7125', '#fb4e08'];

/** Layout of the channel page at a 1440 px wide window. All film geometry derives from this. */
export const PAGE = {w: 1440, h: 900};
export const G = {
  masthead: 56,
  guide: 240,
  banner: {x: 305, y: 56, w: 1070, h: 172.47, r: 16},
  avatar: {x: 305, y: 262.47, w: 160, h: 160},
  name: {x: 481, y: 247.47, w: 166.31, h: 43},
  subscribe: {x: 481, y: 392.47, w: 94.53, h: 40},
  /** Subscribe pill once subscribed: bell + label + chevron. */
  subscribed: {w: 162.6},
  join: {x: 583.53, y: 392.47, w: 89.09, h: 40},
  community: {x: 680.62, y: 392.47, w: 134.15, h: 40},
  gap: 8,
};
