import React from 'react';
import {clamp, EASE} from '../lib/motion';
import {FONT} from '../theme/tokens';

// Figma-flavoured overlays: multiplayer cursors, selection boxes, frame labels,
// the dotted canvas and SaaS-style step callouts.

export const ORANGE = '#f04304';
export const ORANGE_HI = '#ff6a2b';

/** Figma multiplayer cursor: solid arrow + name tag. */
export const FigmaCursor: React.FC<{
  x: number;
  y: number;
  label: string;
  color?: string;
  textColor?: string;
  press?: number;
  opacity?: number;
  scale?: number;
}> = ({x, y, label, color = ORANGE, textColor = '#fff', press = 0, opacity = 1, scale = 1}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: 0,
      height: 0,
      opacity,
      transform: `scale(${scale * (1 - press * 0.14)})`,
      transformOrigin: '0 0',
      zIndex: 60,
    }}
  >
    <svg viewBox="0 0 24 24" width={30} height={30} style={{position: 'absolute', left: -6, top: -4, overflow: 'visible', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))'}}>
      <path
        d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87a.5.5 0 0 0 .35-.85L6.35 2.86a.5.5 0 0 0-.85.35Z"
        fill={color}
        stroke="#fff"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
    <div
      style={{
        position: 'absolute',
        left: 16,
        top: 22,
        padding: '5px 10px',
        borderRadius: 8,
        background: color,
        color: textColor,
        fontFamily: FONT.display,
        fontWeight: 600,
        fontSize: 15,
        whiteSpace: 'nowrap',
        boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
      }}
    >
      {label}
    </div>
  </div>
);

/** Figma selection: outline, corner handles, name above, size below. */
export const SelectionBox: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  p: number;
  name?: string;
  dims?: string;
  color?: string;
  radius?: number;
  /** line width in px at the box's own scale */
  line?: number;
}> = ({x, y, w, h, p, name, dims, color = ORANGE, radius = 0, line = 1.5}) => {
  if (p <= 0) return null;
  const e = EASE.out(clamp(p));
  const pad = 6;
  const handle = 8;
  const corners = [
    [x - pad, y - pad],
    [x + w + pad, y - pad],
    [x - pad, y + h + pad],
    [x + w + pad, y + h + pad],
  ];
  return (
    <div style={{position: 'absolute', left: 0, top: 0, opacity: clamp(p * 2), pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: x - pad,
          top: y - pad,
          width: w + pad * 2,
          height: h + pad * 2,
          border: `${line}px solid ${color}`,
          borderRadius: radius,
          transform: `scale(${1.06 - e * 0.06})`,
          boxShadow: `0 0 0 1px rgba(0,0,0,0.25)`,
        }}
      />
      {corners.map(([cx, cy], i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: cx - handle / 2,
            top: cy - handle / 2,
            width: handle,
            height: handle,
            background: '#fff',
            border: `${line}px solid ${color}`,
            transform: `scale(${EASE.outBack(clamp(p * 1.4 - i * 0.08))})`,
          }}
        />
      ))}
      {name ? (
        <div
          style={{
            position: 'absolute',
            left: x - pad,
            top: y - pad - 26,
            fontFamily: FONT.display,
            fontWeight: 600,
            fontSize: 14,
            color,
            whiteSpace: 'nowrap',
            opacity: e,
          }}
        >
          {name}
        </div>
      ) : null}
      {dims ? (
        <div
          style={{
            position: 'absolute',
            left: x + w / 2,
            top: y + h + pad + 8,
            transform: `translateX(-50%) translateY(${(1 - e) * 6}px)`,
            padding: '3px 8px',
            borderRadius: 5,
            background: color,
            color: '#fff',
            fontFamily: FONT.display,
            fontWeight: 600,
            fontSize: 13,
            whiteSpace: 'nowrap',
            opacity: e,
          }}
        >
          {dims}
        </div>
      ) : null}
    </div>
  );
};

/** Figma frame name, shown above a frame's top-left corner. */
export const FrameLabel: React.FC<{x: number; y: number; text: string; opacity: number; size?: number}> = ({x, y, text, opacity, size = 15}) =>
  opacity > 0 ? (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y - size * 2,
        display: 'flex',
        alignItems: 'center',
        gap: size * 0.4,
        fontFamily: FONT.display,
        fontWeight: 500,
        fontSize: size,
        color: 'rgba(255,255,255,0.55)',
        opacity,
        whiteSpace: 'nowrap',
      }}
    >
      <svg viewBox="0 0 12 12" width={size * 0.8} height={size * 0.8}>
        <path d="M3 0v12M9 0v12M0 3h12M0 9h12" stroke="rgba(255,255,255,0.55)" strokeWidth={1.2} />
      </svg>
      {text}
    </div>
  ) : null;

/** Infinite-feeling Figma canvas: dot grid in world space. */
export const DotCanvas: React.FC<{opacity?: number}> = ({opacity = 1}) => (
  <div
    style={{
      position: 'absolute',
      left: -4000,
      top: -3000,
      width: 8000,
      height: 6000,
      opacity,
      backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.11) 1.3px, transparent 1.6px)',
      backgroundSize: '26px 26px',
    }}
  />
);

/** SaaS lower-third: step number + title with masked slide-up. */
export const Callout: React.FC<{f: number; start: number; end: number; step: string; title: string; done?: number}> = ({
  f,
  start,
  end,
  step,
  title,
  done = 0,
}) => {
  const p = EASE.out(clamp((f - start) / 12));
  const o = EASE.in(clamp((f - (end - 8)) / 8));
  if (f < start || f > end) return null;
  const words = title.split(' ');
  return (
    <div style={{position: 'absolute', left: 110, bottom: 120, opacity: 1 - o, transform: `translateY(${o * -16}px)`}}>
      <div
        style={{
          position: 'absolute',
          left: -60,
          right: -260,
          top: -70,
          bottom: -60,
          background: 'radial-gradient(ellipse at 20% 60%, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 70%)',
        }}
      />
      <div style={{display: 'flex', alignItems: 'center', gap: 14, opacity: p, transform: `translateY(${(1 - p) * 10}px)`, position: 'relative'}}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: done > 0.5 ? '#2ba640' : ORANGE,
            color: '#fff',
            fontFamily: FONT.display,
            fontWeight: 700,
            fontSize: 17,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {done > 0.5 ? '✓' : step}
        </div>
        <div style={{height: 2, width: 120 * p, background: `linear-gradient(90deg, ${ORANGE}, rgba(240,67,4,0))`}} />
      </div>
      <div style={{display: 'flex', gap: 18, marginTop: 14, position: 'relative'}}>
        {words.map((w, i) => {
          const q = EASE.out(clamp((f - start - 3 - i * 2.5) / 12));
          return (
            <div key={i} style={{overflow: 'hidden', paddingBottom: 6}}>
              <div
                style={{
                  fontFamily: FONT.display,
                  fontWeight: 800,
                  fontSize: 64,
                  letterSpacing: -2,
                  color: '#fff',
                  lineHeight: 1,
                  transform: `translateY(${(1 - q) * 105}%)`,
                }}
              >
                {w}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
