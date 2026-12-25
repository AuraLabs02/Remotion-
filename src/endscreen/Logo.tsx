import {getLength, getPointAtLength} from '@remotion/paths';
import React from 'react';
import {LEAD_IN, LOGO_LINES, LOGO_PARTS} from './logoPaths';
import {clamp as c01} from './motion';

export type LogoPart = keyof typeof LOGO_PARTS;
const PARTS: LogoPart[] = ['cloud', 'lt', 'slash', 'gt'];

// Centre-lines sampled once; the pen is an envelope of discs along these points.
const STEP = 2;
type Line = {len: number; pts: {x: number; y: number}[]};
const sample = (d: string, step: number): Line => {
  const len = getLength(d);
  const n = Math.ceil(len / step);
  return {len, pts: Array.from({length: n + 1}, (_, i) => getPointAtLength(d, (len * i) / n) as {x: number; y: number})};
};
const LINES = Object.fromEntries(PARTS.map((p) => [p, sample(LOGO_LINES[p], STEP)])) as Record<LogoPart, Line>;
const LEAD = sample(LEAD_IN, 6);

/** Half-width at the pen tip, half-width that fully covers the artwork, and how long the swell between them is. */
const BRUSH: Record<LogoPart, {tip: number; full: number; tail: number}> = {
  cloud: {tip: 4.6, full: 52, tail: 760},
  lt: {tip: 19.5, full: 35, tail: 60},
  slash: {tip: 17.5, full: 35, tail: 60},
  gt: {tip: 19.5, full: 35, tail: 60},
};

const disc = (x: number, y: number, r: number) =>
  `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0Z`;

/** Smooth tapered brush stroke covering the first `v` of a part. */
const brushPath = (part: LogoPart, v: number) => {
  const {len, pts} = LINES[part];
  const {tip, full, tail} = BRUSH[part];
  // the pen runs past the end so the swell can finish
  const pen = v * (len + tail);
  const radius = (s: number) => {
    const k = c01((pen - s) / tail);
    // glyph strokes grow out of nothing instead of popping up as a dot
    return (tip + (full - tip) * k * k * (3 - 2 * k)) * (part === 'cloud' ? 1 : c01(v * 9));
  };
  let d = '';
  let last = -1e9;
  for (let i = 0; i < pts.length; i++) {
    const s = (len * i) / (pts.length - 1);
    if (s > pen) break;
    const r = radius(s);
    // thin parts need every point, wide parts far fewer
    if (s - last < Math.min(5, r * 0.18) && i !== pts.length - 1) continue;
    last = s;
    d += disc(pts[i].x, pts[i].y, r);
  }
  // the tip itself, exactly where the pen is, so it glides instead of hopping from point to point
  const s = Math.min(pen, len);
  const j = (s / len) * (pts.length - 1);
  const [p, q, f] = [pts[Math.floor(j)], pts[Math.ceil(j)], j % 1];
  return d + disc(p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f, radius(s));
};

/** One pen stroke: the line coming in, then the whole cloud, then the swell catching up. */
export const PEN = {
  total: LEAD.len + LINES.cloud.len + BRUSH.cloud.tail,
  /** Length of line that trails behind the pen on its way in. */
  trail: 1000,
};
/** Progress of the cloud part once the pen has travelled `s`. */
const cloudAt = (s: number) => c01((s - LEAD.len) / (LINES.cloud.len + BRUSH.cloud.tail));

/** Position of the pen after travelling `s`, in the logo's 900 × 900 space. */
export const penAt = (s: number) => {
  const {len, pts} = s < LEAD.len ? LEAD : LINES.cloud;
  const k = c01((s < LEAD.len ? s : s - LEAD.len) / len);
  return pts[Math.round(k * (pts.length - 1))];
};

/** The incoming line as a thin ribbon that fades to nothing at its tail. */
const leadPath = (s: number) => {
  const {len, pts} = LEAD;
  const from = Math.max(0, s - PEN.trail);
  const to = Math.min(len, s);
  if (to - from < 1) return '';
  const left: string[] = [];
  const right: string[] = [];
  const n = pts.length - 1;
  for (let i = Math.floor((from / len) * n); i <= Math.ceil((to / len) * n); i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n, i + 1)];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const at = Math.min(to, Math.max(from, (i / n) * len));
    const j = (at / len) * n;
    const p0 = pts[Math.floor(j)];
    const p1 = pts[Math.min(n, Math.floor(j) + 1)];
    const f = j - Math.floor(j);
    const p = {x: p0.x + (p1.x - p0.x) * f, y: p0.y + (p1.y - p0.y) * f};
    const r = BRUSH.cloud.tip * Math.min(1, (at - (s - PEN.trail)) / (PEN.trail * 0.55));
    const nx = (-(b.y - a.y) / d) * r;
    const ny = ((b.x - a.x) / d) * r;
    left.push(`${(p.x + nx).toFixed(2)} ${(p.y + ny).toFixed(2)}`);
    right.push(`${(p.x - nx).toFixed(2)} ${(p.y - ny).toFixed(2)}`);
  }
  return `M${left.join('L')}L${right.reverse().join('L')}Z`;
};

type LogoProps = {
  /** Distance the pen has travelled (see PEN) and progress of the code glyph, 0→1 each. Omit for the finished logo. */
  draw?: {pen: number; lt: number; slash: number; gt: number};
  color?: string;
  id?: string;
};

/**
 * The real logo as an SVG group in its own 900 × 900 space. While `draw` is
 * running the line leaves the pen thin and swells to its full weight behind the tip.
 */
export const LogoShape: React.FC<LogoProps> = ({draw, color, id = 'cc'}) => {
  const fill = color ?? `url(#${id}-f)`;
  const done = (p: LogoPart) => (!draw ? 1 : p === 'cloud' ? cloudAt(draw.pen) : c01(draw[p]));
  const lead = draw ? leadPath(draw.pen) : '';
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-f`} gradientUnits="userSpaceOnUse" x1="0" y1="178" x2="0" y2="638">
          <stop offset="0" stopColor="rgb(249,77,2)" />
          <stop offset="1" stopColor="rgb(237,60,3)" />
        </linearGradient>
        {draw
          ? PARTS.map((p) => {
              const v = done(p);
              if (v <= 0 || v >= 1) return null;
              return (
                <mask key={p} id={`${id}-${p}`} maskUnits="userSpaceOnUse" x={0} y={0} width={900} height={900}>
                  <path d={brushPath(p, v)} fill="#fff" />
                </mask>
              );
            })
          : null}
      </defs>
      {lead ? <path d={lead} fill={color ?? '#f04304'} /> : null}
      {PARTS.map((p) => {
        const v = done(p);
        if (v <= 0) return null;
        return <path key={p} d={LOGO_PARTS[p]} fill={fill} mask={v < 1 ? `url(#${id}-${p})` : undefined} />;
      })}
    </g>
  );
};
