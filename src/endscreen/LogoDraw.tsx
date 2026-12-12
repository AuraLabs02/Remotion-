import {getPointAtLength, getLength} from '@remotion/paths';
import React from 'react';
import {Img} from 'remotion';
import {REAL} from '../ui/assets';
import {CloudCodesMark} from '../ui/Brand';

// Draws the real Cloud Codes logo stroke by stroke. The original logo artwork
// (public/brand/logo-mark.png, cut out of the channel avatar) is revealed through
// a mask that follows the logo's own centre-lines, traced in its 900×900 space.

const CLOUD =
  'M 310 611 L 268 613 A 118 118 0 1 1 300.5 381.6 L 298.9 379.3 A 156 156 0 1 1 609.4 349.4 L 593 356 A 127.7 127.7 0 1 1 613 609.7 L 575 611';
const LT = 'M 368 414 L 306 481 L 368 548';
const GT = 'M 532 414 L 594 481 L 532 548';
const SLASH = 'M 478 362 L 406 616';

const CLOUD_LEN = getLength(CLOUD);

type Props = {
  size: number;
  /** 0→1 cloud outline drawn */
  cloud: number;
  /** 0→1 code glyph drawn */
  glyph: number;
  /** 0→1 glow strength */
  glow?: number;
  id?: string;
};

export const LogoDraw: React.FC<Props> = ({size, cloud, glyph, glow = 0, id = 'ld'}) => {
  const c = Math.max(0, Math.min(1, cloud));
  const g = Math.max(0, Math.min(1, glyph));
  const tip = c > 0 && c < 1 ? getPointAtLength(CLOUD, CLOUD_LEN * c) : null;
  const glowCss = glow > 0.01 ? `drop-shadow(0 0 ${size * 0.012 * glow}px rgba(255,110,40,${0.8 * glow})) drop-shadow(0 0 ${size * 0.05 * glow}px rgba(240,67,4,${0.5 * glow}))` : undefined;

  if (!REAL.mark) {
    // No real artwork available: reveal the stand-in mark with a simple wipe.
    return (
      <div style={{width: size, height: size, clipPath: `inset(0 ${100 - c * 100}% 0 0)`, filter: glowCss}}>
        <CloudCodesMark size={size} id={`${id}-fallback`} />
      </div>
    );
  }

  const dash = (p: number) => ({strokeDasharray: '1 1', strokeDashoffset: 1 - p});
  return (
    <div style={{width: size, height: size, position: 'relative', filter: glowCss}}>
      {/* preload so Remotion waits for the artwork before capturing */}
      <Img src={REAL.mark} style={{position: 'absolute', width: 1, height: 1, opacity: 0}} />
      <svg viewBox="0 0 900 900" width={size} height={size} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <defs>
          <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x={0} y={0} width={900} height={900}>
            <rect x={0} y={0} width={900} height={900} fill="black" />
            <g fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round">
              <path d={CLOUD} pathLength={1} strokeWidth={96} {...dash(c)} />
              <path d={LT} pathLength={1} strokeWidth={66} {...dash(g)} />
              <path d={GT} pathLength={1} strokeWidth={66} {...dash(g)} />
              <path d={SLASH} pathLength={1} strokeWidth={66} {...dash(Math.max(0, g * 1.25 - 0.25))} />
            </g>
          </mask>
          <radialGradient id={`${id}-tip`}>
            <stop offset="0" stopColor="#fff6e8" />
            <stop offset="0.35" stopColor="#ffb070" stopOpacity="0.9" />
            <stop offset="1" stopColor="#f04304" stopOpacity="0" />
          </radialGradient>
        </defs>
        <image href={REAL.mark} x={0} y={0} width={900} height={900} mask={`url(#${id}-m)`} />
        {tip ? <circle cx={tip.x} cy={tip.y} r={46} fill={`url(#${id}-tip)`} /> : null}
      </svg>
    </div>
  );
};
