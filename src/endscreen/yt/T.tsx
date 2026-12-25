import React from 'react';
import data from './glyphs.json';
import {YT} from './tokens';

type Face = {upm: number; ascent: number; descent: number; glyphs: Record<string, string>; adv: Record<string, number>; kern: Record<string, number>};
export type Weight = 400 | 500 | 700;
const FACE = data as unknown as Record<string, Face>;
const faceOf = (w: Weight) => FACE[`Roboto-${w}`];

/** Width of a line of text in px. */
export const textWidth = (text: string, size: number, weight: Weight = 400, tracking = 0) => {
  const f = faceOf(weight);
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    w += (f.adv[c] ?? f.adv[' ']) + (i < text.length - 1 ? (f.kern[c + text[i + 1]] ?? 0) : 0);
  }
  return (w * size) / f.upm + tracking * Math.max(0, text.length - 1);
};

/** Greedy word wrap, with an ellipsis if it runs past `lines`. */
export const wrapText = (text: string, size: number, weight: Weight, width: number, lines: number) => {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size, weight) <= width || !line) {
      line = next;
      continue;
    }
    out.push(line);
    line = word;
  }
  out.push(line);
  if (out.length <= lines) return out;
  let last = out.slice(lines - 1).join(' ');
  while (textWidth(`${last}...`, size, weight) > width) last = last.slice(0, -1).trimEnd();
  return [...out.slice(0, lines - 1), `${last}...`];
};

type TProps = {
  children: string;
  /** Left edge (or centre / right edge, see `align`). */
  x?: number;
  /** Baseline. */
  y?: number;
  size?: number;
  weight?: Weight;
  color?: string;
  align?: 'left' | 'center' | 'right';
  tracking?: number;
  opacity?: number;
  style?: React.CSSProperties;
};

/**
 * One line of Roboto drawn as outlines. Browser text snaps to whole pixels and
 * shimmers in slow moves; outlines glide.
 */
export const T: React.FC<TProps> = ({children, x = 0, y = 0, size = 14, weight = 400, color = YT.text, align = 'left', tracking = 0, opacity, style}) => {
  const f = faceOf(weight);
  const k = size / f.upm;
  const w = textWidth(children, size, weight, tracking);
  const left = align === 'left' ? x : align === 'center' ? x - w / 2 : x - w;
  let pen = 0;
  const glyphs: React.ReactNode[] = [];
  for (let i = 0; i < children.length; i++) {
    const c = f.glyphs[children[i]] === undefined ? ' ' : children[i];
    if (f.glyphs[c]) glyphs.push(<path key={i} d={f.glyphs[c]} transform={`translate(${pen} 0)`} />);
    pen += f.adv[c] + (i < children.length - 1 ? (f.kern[c + children[i + 1]] ?? 0) : 0) + tracking / k;
  }
  return (
    <svg width={1} height={1} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity, ...style}} role="img" aria-label={children}>
      <g transform={`translate(${left} ${y}) scale(${k} ${-k})`} fill={color}>
        {glyphs}
      </g>
    </svg>
  );
};
