import React from 'react';
import {Icon} from './Icon';
import {ICON_PATHS} from './paths';
import {T} from './T';
import {G, HOT, YT} from './tokens';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const c01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const t = c01(v);
  return t * t * (3 - 2 * t);
};

export const subscribeWidth = (subscribed: number) => mix(G.subscribe.w, G.subscribed.w, subscribed);

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const blend = (a: string, b: string, k: number) => {
  const [x, y] = [hex(a), hex(b)];
  return `#${x.map((v, i) => Math.round(mix(v, y[i], c01(k))).toString(16).padStart(2, '0')).join('')}`;
};

type PillProps = {
  id: string;
  w: number;
  h: number;
  /** Colours, top and bottom. */
  from: [string, string];
  /** Colour flooding in from a point (fractions of the pill), 0→1. */
  flood?: {to: [string, string]; k: number; x: number; y: number};
};

/** A pill drawn as one shape in one colour, so no rim of another colour ever shows at its edge. */
export const PillShape: React.FC<PillProps> = ({id, w, h, from, flood}) => {
  const done = flood !== undefined && flood.k >= 1;
  const base = done ? flood.to : from;
  const spreading = flood !== undefined && flood.k > 0 && !done;
  const grad = (name: string, c: [string, string]) => (
    <linearGradient id={name} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={c[0]} />
      <stop offset="1" stopColor={c[1]} />
    </linearGradient>
  );
  return (
    <g>
      <defs>
        {grad(`${id}-a`, base)}
        {spreading ? grad(`${id}-b`, flood.to) : null}
        {spreading ? (
          <clipPath id={`${id}-c`}>
            <circle cx={w * flood.x} cy={h * flood.y} r={Math.max(0.01, flood.k * w * 1.05)} />
          </clipPath>
        ) : null}
      </defs>
      <rect width={w} height={h} rx={h / 2} fill={`url(#${id}-a)`} />
      {spreading ? <rect width={w} height={h} rx={h / 2} fill={`url(#${id}-b)`} clipPath={`url(#${id}-c)`} /> : null}
    </g>
  );
};

/** YouTube's grey pill on the page background. */
export const GREY: [string, string] = ['#272727', '#272727'];
export const WHITE: [string, string] = ['#f1f1f1', '#f1f1f1'];

type SubscribeProps = {
  id?: string;
  /** 0 = Subscribe, 1 = Subscribed: width and label. */
  subscribed?: number;
  /** Colour spreading from the press point, 0→1. */
  fill?: number;
  /** …and settling into YouTube's grey “Subscribed” pill, 0→1. */
  settle?: number;
  hover?: number;
  press?: number;
  /** Bell swing in degrees. */
  bell?: number;
  /** Opacity of the label alone. */
  label?: number;
};

/** The channel page Subscribe button, turning into “Subscribed”. */
export const SubscribePill: React.FC<SubscribeProps> = ({id = 'sub', subscribed = 0, fill = 0, settle = 0, hover = 0, press = 0, bell = 0, label = 1}) => {
  const w = subscribeWidth(subscribed);
  const white = blend('#f1f1f1', '#d9d9d9', hover);
  const out = smooth(c01(subscribed) / 0.4);
  const inn = smooth((c01(subscribed) - 0.3) / 0.6);
  const hot: [string, string] = [blend(HOT[0], GREY[0], settle), blend(HOT[1], GREY[1], settle)];
  const x0 = w / 2 - G.subscribed.w / 2;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1, height: 1, transform: press ? `translate(${w / 2}px, 20px) scale(${1 - press * 0.05}) translate(${-w / 2}px, -20px)` : undefined}}>
      <svg width={1} height={1} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <PillShape id={id} w={w} h={40} from={[white, white]} flood={{to: hot, k: fill, x: 74 / w, y: 0.7}} />
      </svg>
      <T x={w / 2} y={25 - 14 * out} weight={500} align="center" color={YT.ink} opacity={(1 - out) * label}>
        Subscribe
      </T>
      {inn > 0 ? (
        <>
          <svg width={1} height={1} fill="#fff" style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: inn}}>
            <g transform={`translate(${x0 + 16} ${8 + 14 * (1 - inn)}) rotate(${bell} 12 2)`}>
              {ICON_PATHS.bell.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
          </svg>
          <T x={x0 + 46} y={25 + 14 * (1 - inn)} weight={500} color="#fff" opacity={inn}>
            Subscribed
          </T>
          <Icon name="chevronDown" color="#fff" x={x0 + G.subscribed.w - 40} y={8 + 14 * (1 - inn)} opacity={inn} />
        </>
      ) : null}
    </div>
  );
};

/** Resting Community button. */
export const CommunityPill: React.FC = () => (
  <div style={{position: 'relative', width: G.community.w, height: 40, borderRadius: 20, background: GREY[0]}}>
    <Icon name="community" color={YT.text} style={{position: 'absolute', left: 16, top: 8}} />
    <T x={45.6} y={25} weight={500}>
      Community
    </T>
  </div>
);
