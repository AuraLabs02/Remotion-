import React from 'react';
import {AbsoluteFill, Audio, Img, random, staticFile, useCurrentFrame} from 'remotion';
import {CHANNEL, VIDEOS} from '../config/channel';
import {Shockwave, Sparkles, Star4} from '../fx/Particles';
import {clamp, EASE, kf, lerp, springAt, SPRING} from '../lib/motion';
import {FONT} from '../theme/tokens';
import {REAL} from '../ui/assets';
import {ClickRing, Cursor, cursorAt} from '../ui/Cursor';
import {Icon, type IconName} from '../ui/Icon';
import {LogoDraw} from './LogoDraw';

// 15-second YouTube end screen for Cloud Codes.
// Layout follows YouTube's end-screen grid so the real interactive elements
// (video cards + Subscribe) can be placed exactly over the designed slots.

export const END_FPS = 30;
export const END_DURATION = 450;

export const COPY = {
  thanks: 'THANKS FOR WATCHING',
  tagline: ['BUILD.', 'SOLVE.', 'DEPLOY.'],
  watchNext: 'WATCH NEXT',
  latest: 'LATEST UPLOAD',
  subscribe: 'SUBSCRIBE',
  subscribed: 'SUBSCRIBED',
  memberTitle: 'BECOME A MEMBER',
  memberSub: 'Support Cloud Codes and unlock member perks',
  perks: [
    {icon: 'badge' as IconName, text: 'Loyalty badges'},
    {icon: 'emoji' as IconName, text: 'Custom emoji'},
    {icon: 'video' as IconName, text: 'Members-only content'},
  ],
  join: 'JOIN',
  joinHint: 'Tap JOIN under the video',
};

// Palette sampled from the channel logo and banner.
const C = {
  orange: '#f04304',
  orangeHi: '#ff6a2b',
  orangeDeep: '#c43400',
  ink: '#0a0a0b',
  panel: '#141416',
  line: 'rgba(255,255,255,0.10)',
  text: '#f2f2f3',
  muted: '#9b9ba3',
};

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// ── layout (1920×1080) ───────────────────────────────────────────────
export const SLOTS = [
  {x: 120, y: 236, w: 640, h: 360, label: COPY.watchNext, video: 0},
  {x: 1160, y: 236, w: 640, h: 360, label: COPY.latest, video: 1},
];
export const CIRCLE = {x: 960, y: 404, d: 300};
const SUB_BTN = {x: 960, y: 618, w: 316, h: 66};
const PANEL = {x: 120, y: 724, w: 1680, h: 232};
const JOIN_BTN = {x: 1468, y: 774, w: 292, h: 88};

// ── timeline (frames) ────────────────────────────────────────────────
const T = {
  drawCloud: [3, 29],
  drawGlyph: [25, 37],
  hit: 36,
  move: [50, 72],
  ring: [60, 84],
  header: 62,
  slots: 68,
  subBtn: 82,
  panel: 92,
  subClick: 126,
  joinClick: 186,
  fadeOut: 438,
};

export const EndScreen: React.FC = () => {
  const f = useCurrentFrame();

  const intro = EASE.out(clamp(f / 10));
  const cloud = EASE.inOut(clamp((f - T.drawCloud[0]) / (T.drawCloud[1] - T.drawCloud[0])));
  const glyph = EASE.out(clamp((f - T.drawGlyph[0]) / (T.drawGlyph[1] - T.drawGlyph[0])));
  const hit = Math.exp(-Math.max(0, f - T.hit) / 6) * (f >= T.hit ? 1 : 0);
  const move = EASE.inOutStrong(clamp((f - T.move[0]) / (T.move[1] - T.move[0])));

  // logo: centre stage (420px) → inside the subscribe circle (same framing as the avatar)
  const logoSize = lerp(430, CIRCLE.d, move);
  const logoX = lerp(960, CIRCLE.x, move);
  const logoY = lerp(470, CIRCLE.y, move);
  // dark disc grows in behind the moving logo; the avatar art itself appears only once
  // the drawn logo sits exactly on top of it, so the hand-over is seamless
  const avatarIn = clamp((f - T.move[0] - 4) / 14);
  const avatarArt = clamp((f - T.move[1]) / 4);
  const markOut = clamp((f - T.move[1] - 2) / 4);

  const fade = 1 - clamp((f - T.fadeOut) / (END_DURATION - T.fadeOut));
  const beat = f >= T.hit ? Math.exp(-(((f - T.hit) % 15) / 15) * 4) : 0;

  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AbsoluteFill style={{opacity: intro * fade}}>
        <Background f={f} beat={beat} />

        {/* intro text under the drawing logo */}
        <ThanksLine f={f} />

        <Header f={f} />
        {SLOTS.map((s, i) => (
          <VideoSlot key={s.label} f={f} slot={s} start={T.slots + i * 6} />
        ))}
        <SubscribeCircle f={f} avatarIn={avatarIn} avatarArt={avatarArt} beat={beat} />
        <SubscribeButton f={f} />
        <MemberPanel f={f} />

        {/* the logo itself, drawn then flown into the circle */}
        {markOut < 1 ? (
          <div
            style={{
              position: 'absolute',
              left: logoX - logoSize / 2,
              top: logoY - logoSize / 2,
              opacity: 1 - markOut,
              transform: `scale(${1 + hit * 0.035})`,
            }}
          >
            <LogoDraw size={logoSize} cloud={cloud} glyph={glyph} glow={Math.max(0, (0.3 + hit * 0.35) * (1 - move))} id="end" />
          </div>
        ) : null}
        <div style={{position: 'absolute', left: 0, top: 0}}>
          <Shockwave frame={f} start={T.hit + 1} x={960} y={470} from={240} to={900} dur={24} color={rgba(C.orange, 0.85)} width={5} />
          <Sparkles frame={f} start={T.hit} x={960} y={470} radius={240} count={14} seed="es-hit" size={18} life={34} color="#ffd2b0" />
        </div>

        <CursorDemo f={f} />
        <Finish f={f} />
      </AbsoluteFill>
      <Audio src={staticFile('audio/endscreen-mix.wav')} />
    </AbsoluteFill>
  );
};

// ── pieces ───────────────────────────────────────────────────────────

const Background: React.FC<{f: number; beat: number}> = ({f, beat}) => (
  <AbsoluteFill>
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 70% 60% at 50% 42%, #18181b 0%, ${C.ink} 70%)`,
      }}
    />
    {/* soft brand glow behind the circle, breathing with the beat */}
    <div
      style={{
        position: 'absolute',
        left: CIRCLE.x - 520,
        top: CIRCLE.y - 420,
        width: 1040,
        height: 840,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${rgba(C.orange, 0.16 + beat * 0.05)} 0%, ${rgba(C.orange, 0.05)} 38%, rgba(0,0,0,0) 68%)`,
        opacity: clamp((f - 30) / 30),
      }}
    />
    {/* technical grid, masked to the centre */}
    <AbsoluteFill
      style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
        backgroundSize: '64px 64px',
        backgroundPosition: `${(f * 0.25) % 64}px ${(f * 0.15) % 64}px`,
        WebkitMaskImage: 'radial-gradient(ellipse 60% 55% at 50% 45%, black 0%, transparent 100%)',
        maskImage: 'radial-gradient(ellipse 60% 55% at 50% 45%, black 0%, transparent 100%)',
      }}
    />
    {/* rising embers */}
    {Array.from({length: 26}).map((_, i) => {
      const r = (k: string) => random(`ember-${i}-${k}`);
      const speed = 0.35 + r('v') * 0.6;
      const y = 1100 - ((f * speed + r('y') * 1200) % 1200);
      const x = r('x') * 1920 + Math.sin(f * 0.02 + i) * 14;
      const s = 2 + r('s') * 3;
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: s,
            height: s,
            borderRadius: '50%',
            background: i % 3 ? C.orangeHi : '#ffd2b0',
            opacity: (0.15 + r('o') * 0.35) * clamp((f - 40) / 40),
            boxShadow: `0 0 ${s * 3}px ${rgba(C.orange, 0.8)}`,
          }}
        />
      );
    })}
  </AbsoluteFill>
);

const Finish: React.FC<{f: number}> = ({f}) => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.55) 100%)'}} />
    <AbsoluteFill
      style={{
        opacity: 0.05,
        mixBlendMode: 'overlay',
        backgroundImage: `url(${staticFile('fx/grain.png')})`,
        backgroundPosition: `${Math.floor(random(`g${f}`) * 256)}px ${Math.floor(random(`h${f}`) * 256)}px`,
      }}
    />
    <Img src={staticFile('fx/grain.png')} style={{position: 'absolute', width: 1, height: 1, opacity: 0}} />
  </AbsoluteFill>
);

const ThanksLine: React.FC<{f: number}> = ({f}) => {
  const chars = Array.from(COPY.thanks);
  const out = EASE.in(clamp((f - T.move[0]) / 10));
  if (out >= 1) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 728,
        display: 'flex',
        justifyContent: 'center',
        fontFamily: FONT.brand,
        fontWeight: 600,
        fontSize: 30,
        letterSpacing: 12,
        color: C.text,
        opacity: 1 - out,
        transform: `translateY(${-out * 20}px)`,
      }}
    >
      {chars.map((ch, i) => {
        const p = EASE.out(clamp((f - 20 - i * 0.9) / 12));
        return (
          <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', opacity: p, transform: `translateY(${(1 - p) * 18}px)`}}>
            {ch}
          </span>
        );
      })}
    </div>
  );
};

const Header: React.FC<{f: number}> = ({f}) => {
  const p = EASE.out(clamp((f - T.header) / 18));
  const line = EASE.inOut(clamp((f - T.header + 4) / 22));
  const comet = ((f - 120) % 120) / 120;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 74,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          opacity: p,
          transform: `translateX(${(1 - p) * -24}px)`,
        }}
      >
        {REAL.mark ? <Img src={REAL.mark} style={{width: 58, height: 58, margin: -6}} /> : null}
        <span style={{fontFamily: FONT.brand, fontWeight: 700, fontSize: 32, letterSpacing: 5, color: C.text}}>
          {CHANNEL.name.toUpperCase()}
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          right: 120,
          top: 84,
          display: 'flex',
          gap: 14,
          fontFamily: FONT.brand,
          fontWeight: 600,
          fontSize: 25,
          letterSpacing: 5,
        }}
      >
        {COPY.tagline.map((w, i) => {
          const q = EASE.out(clamp((f - T.header - 4 - i * 5) / 12));
          return (
            <span
              key={w}
              style={{
                color: i === COPY.tagline.length - 1 ? C.orange : i === 1 ? '#d8d8dc' : C.text,
                opacity: q,
                transform: `translateY(${(1 - q) * 14}px)`,
                display: 'inline-block',
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 960 - 840 * line,
          width: 1680 * line,
          top: 150,
          height: 1,
          background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.16), rgba(255,255,255,0))',
        }}
      />
      {f > 120 ? (
        <div
          style={{
            position: 'absolute',
            left: 120 + comet * 1560,
            top: 149,
            width: 120,
            height: 3,
            borderRadius: 2,
            background: `linear-gradient(90deg, rgba(240,67,4,0), ${C.orangeHi}, rgba(240,67,4,0))`,
            opacity: Math.sin(comet * Math.PI),
          }}
        />
      ) : null}
    </>
  );
};

const VideoSlot: React.FC<{f: number; slot: (typeof SLOTS)[number]; start: number}> = ({f, slot, start}) => {
  const p = EASE.out(clamp((f - start) / 20));
  const border = EASE.inOut(clamp((f - start) / 26));
  const img = clamp((f - start - 8) / 16);
  const src = REAL.thumb(slot.video);
  const per = 2 * (slot.w + slot.h);
  const travel = ((f - 110 + slot.video * 45) % 150) / 150;
  const L = 26;
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: slot.x, top: slot.y, width: slot.w, height: slot.h}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: -46,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontFamily: FONT.brand,
          fontWeight: 700,
          fontSize: 24,
          letterSpacing: 5,
          color: C.text,
          opacity: p,
          transform: `translateY(${(1 - p) * 12}px)`,
        }}
      >
        <div style={{width: 6, height: 22, borderRadius: 2, background: C.orange}} />
        {slot.label}
        <span style={{color: C.orange, transform: `translateX(${Math.sin(f * 0.12) * 3}px)`, display: 'inline-block'}}>›</span>
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 16,
          overflow: 'hidden',
          background: C.panel,
          opacity: p,
          transform: `scale(${lerp(0.96, 1, p)})`,
          boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
        }}
      >
        {src ? (
          <Img
            src={src}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: img,
              filter: `blur(${(1 - img) * 12}px) brightness(${0.82 + img * 0.1})`,
              transform: `scale(${1.06 - img * 0.04 + Math.sin(f * 0.01 + slot.video) * 0.005})`,
            }}
          />
        ) : null}
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
        {VIDEOS[slot.video] ? (
          <div
            style={{
              position: 'absolute',
              right: 14,
              bottom: 14,
              background: 'rgba(0,0,0,0.8)',
              color: '#fff',
              fontFamily: FONT.ui,
              fontWeight: 500,
              fontSize: 16,
              padding: '2px 7px',
              borderRadius: 5,
              opacity: img,
            }}
          >
            {VIDEOS[slot.video].duration}
          </div>
        ) : null}
      </div>
      {/* frame: drawn border + travelling light + orange corner brackets */}
      <svg width={slot.w + 20} height={slot.h + 20} style={{position: 'absolute', left: -10, top: -10, overflow: 'visible'}}>
        <rect x={10} y={10} width={slot.w} height={slot.h} rx={16} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={1.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - border} />
        {f > 110 ? (
          <rect
            x={10}
            y={10}
            width={slot.w}
            height={slot.h}
            rx={16}
            fill="none"
            stroke={C.orangeHi}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeDasharray={`${per * 0.08} ${per}`}
            strokeDashoffset={-travel * per}
            style={{filter: `drop-shadow(0 0 6px ${C.orange})`}}
            opacity={0.9}
          />
        ) : null}
        {[
          [10, 10, 1, 1],
          [10 + slot.w, 10, -1, 1],
          [10, 10 + slot.h, 1, -1],
          [10 + slot.w, 10 + slot.h, -1, -1],
        ].map(([x, y, sx, sy], i) => (
          <path
            key={i}
            d={`M ${x} ${y + sy * L * border} L ${x} ${y} L ${x + sx * L * border} ${y}`}
            stroke={C.orange}
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
            transform={`translate(${-sx * 8} ${-sy * 8})`}
            opacity={border}
          />
        ))}
      </svg>
    </div>
  );
};

const SubscribeCircle: React.FC<{f: number; avatarIn: number; avatarArt: number; beat: number}> = ({f, avatarIn, avatarArt, beat}) => {
  const ring = EASE.inOut(clamp((f - T.ring[0]) / (T.ring[1] - T.ring[0])));
  const r1 = CIRCLE.d / 2 + 20;
  const r2 = CIRCLE.d / 2 + 38;
  const spin = (f - T.ring[0]) * 1.2;
  const pulse = 1 + beat * 0.012;
  const size = CIRCLE.d + 100;
  return (
    <div style={{position: 'absolute', left: CIRCLE.x - size / 2, top: CIRCLE.y - size / 2, width: size, height: size}}>
      <div
        style={{
          position: 'absolute',
          left: 50,
          top: 50,
          width: CIRCLE.d,
          height: CIRCLE.d,
          borderRadius: '50%',
          overflow: 'hidden',
          opacity: avatarIn,
          transform: `scale(${lerp(0.92, 1, EASE.out(avatarIn)) * pulse})`,
          boxShadow: `0 0 0 2px rgba(255,255,255,0.06), 0 20px 60px rgba(0,0,0,0.7), 0 0 ${60 + beat * 30}px ${rgba(C.orange, 0.25 + beat * 0.1)}`,
          background: '#0d0d0f',
        }}
      >
        {REAL.avatar ? <Img src={REAL.avatar} style={{width: '100%', height: '100%', objectFit: 'cover', opacity: avatarArt}} /> : null}
      </div>
      <svg width={size} height={size} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <defs>
          <linearGradient id="es-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={C.orangeHi} />
            <stop offset="0.5" stopColor={C.orange} />
            <stop offset="1" stopColor={C.orangeDeep} stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r2} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={1.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ring} />
        <g transform={`rotate(${spin - 90} ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r1}
            fill="none"
            stroke="url(#es-ring)"
            strokeWidth={5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${0.72 * ring} 1`}
            style={{filter: `drop-shadow(0 0 8px ${rgba(C.orange, 0.9)})`}}
          />
        </g>
        {ring > 0.99
          ? [0, 1, 2, 3].map((k) => {
              const a = ((spin * 0.6 + k * 90) * Math.PI) / 180;
              return (
                <circle
                  key={k}
                  cx={size / 2 + Math.cos(a) * r2}
                  cy={size / 2 + Math.sin(a) * r2}
                  r={3}
                  fill={k % 2 ? '#ffd2b0' : C.orangeHi}
                  opacity={0.8}
                />
              );
            })
          : null}
      </svg>
    </div>
  );
};

const SubscribeButton: React.FC<{f: number}> = ({f}) => {
  const pop = springAt(f, END_FPS, T.subBtn, SPRING.pop);
  const hover = kf(f, [T.subClick - 8, T.subClick - 3], [0, 1]) * (f < T.subClick + 30 ? 1 : 0);
  const press = kf(f, [T.subClick - 3, T.subClick, T.subClick + 5], [0, 1, 0]);
  // the click demo shows "Subscribed", then the button returns to its call to action for the hold
  const done = EASE.inOut(clamp((f - T.subClick - 2) / 10)) * (1 - EASE.inOut(clamp((f - 228) / 8)));
  const breathe = f > 236 ? 1 + Math.sin((f - 236) * 0.105) * 0.012 : 1;
  const ripple = clamp((f - T.subClick) / 16);
  const bellAt = [T.subClick + 8, 250, 340];
  const bell = bellAt.reduce((acc, s) => acc + (f >= s && f < s + 30 ? Math.sin((f - s) * 1.1) * Math.exp(-(f - s) / 9) * 22 : 0), 0);
  if (pop <= 0) return null;
  const isDone = done > 0.5;
  return (
    <div
      style={{
        position: 'absolute',
        left: SUB_BTN.x - SUB_BTN.w / 2,
        top: SUB_BTN.y - SUB_BTN.h / 2,
        width: SUB_BTN.w,
        height: SUB_BTN.h,
        transform: `scale(${pop * (1 - press * 0.05) * breathe})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: SUB_BTN.h / 2,
          overflow: 'hidden',
          background: isDone ? '#232326' : `linear-gradient(135deg, ${C.orangeHi}, ${C.orange} 60%, ${C.orangeDeep})`,
          boxShadow: isDone
            ? `inset 0 0 0 1.5px ${rgba(C.orange, 0.7)}`
            : `0 10px 30px ${rgba(C.orange, 0.35 + hover * 0.25)}, inset 0 1px 0 rgba(255,255,255,0.25)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          fontFamily: FONT.brand,
          fontWeight: 700,
          fontSize: 27,
          letterSpacing: 4,
          color: '#fff',
        }}
      >
        <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: hover * 0.12}} />
        {ripple > 0 && ripple < 1 ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 420,
              height: 420,
              marginLeft: -210,
              marginTop: -210,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.35)',
              transform: `scale(${0.05 + ripple})`,
              opacity: 1 - ripple,
            }}
          />
        ) : null}
        <div style={{transform: `rotate(${bell}deg)`, transformOrigin: '50% 10%', display: 'flex'}}>
          <Icon name={isDone ? 'bellFilled' : 'bell'} size={30} color={isDone ? C.orangeHi : '#fff'} />
        </div>
        <span style={{position: 'relative'}}>{isDone ? COPY.subscribed : COPY.subscribe}</span>
        {isDone ? <Icon name="check" size={26} color={C.orangeHi} /> : null}
      </div>
      <div style={{position: 'absolute', left: SUB_BTN.w / 2, top: SUB_BTN.h / 2}}>
        <Sparkles frame={f} start={T.subClick + 2} x={0} y={0} radius={150} count={12} seed="sub" size={16} life={30} color="#ffd2b0" />
      </div>
    </div>
  );
};

const Badge: React.FC<{size: number}> = ({size}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.26,
      background: `linear-gradient(145deg, ${C.orangeHi}, ${C.orange} 55%, ${C.orangeDeep})`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: `0 12px 30px ${rgba(C.orange, 0.35)}, inset 0 1px 0 rgba(255,255,255,0.3)`,
    }}
  >
    {REAL.mark ? (
      <Img src={REAL.mark} style={{width: size * 1.05, height: size * 1.05, filter: 'brightness(0) invert(1)', margin: -size * 0.02}} />
    ) : (
      <Icon name="star" size={size * 0.55} color="#fff" />
    )}
  </div>
);

const MemberPanel: React.FC<{f: number}> = ({f}) => {
  const p = EASE.out(clamp((f - T.panel) / 22));
  const item = (k: number) => {
    const q = EASE.out(clamp((f - T.panel - 6 - k * 5) / 14));
    return {opacity: q, transform: `translateY(${(1 - q) * 14}px)`};
  };
  const joinPop = springAt(f, END_FPS, T.panel + 14, SPRING.pop);
  const hover = kf(f, [T.joinClick - 10, T.joinClick - 4], [0, 1]) * (f < T.joinClick + 24 ? 1 : 0);
  const press = kf(f, [T.joinClick - 3, T.joinClick, T.joinClick + 5], [0, 1, 0]);
  const ripple = clamp((f - T.joinClick) / 16);
  const burst = Math.exp(-Math.max(0, f - T.joinClick) / 10) * (f >= T.joinClick ? 1 : 0);
  const sweepT = f >= 230 ? ((f - 230) % 60) / 26 : -1;
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: PANEL.x,
        top: PANEL.y,
        width: PANEL.w,
        height: PANEL.h,
        opacity: p,
        transform: `translateY(${(1 - p) * 50}px)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 24,
          background: `linear-gradient(90deg, ${rgba(C.orange, 0.14)} 0%, rgba(255,255,255,0.03) 32%, rgba(255,255,255,0.03) 100%)`,
          boxShadow: `inset 0 0 0 1px ${C.line}, 0 30px 80px rgba(0,0,0,0.5)`,
        }}
      />
      <div style={{position: 'absolute', left: 0, top: 30, bottom: 30, width: 4, borderRadius: 2, background: C.orange}} />
      <div style={{position: 'absolute', left: 44, top: 42, ...item(0)}}>
        <Badge size={96} />
      </div>
      <div style={{position: 'absolute', left: 168, top: 34, ...item(1)}}>
        <div style={{fontFamily: FONT.brand, fontWeight: 700, fontSize: 46, letterSpacing: 4, color: C.text, lineHeight: '56px'}}>
          {COPY.memberTitle}
        </div>
        <div style={{fontFamily: FONT.display, fontWeight: 500, fontSize: 23, color: C.muted, marginTop: 4}}>{COPY.memberSub}</div>
      </div>
      <div style={{position: 'absolute', left: 168, top: 152, display: 'flex', gap: 34}}>
        {COPY.perks.map((perk, k) => {
          const lit = clamp((f - T.joinClick - 4 - k * 8) / 6);
          return (
            <div key={perk.text} style={{display: 'flex', alignItems: 'center', gap: 12, ...item(2 + k)}}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  background: lit > 0 ? `rgba(240,67,4,${0.18 + lit * 0.82})` : rgba(C.orange, 0.16),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `scale(${1 + Math.sin(lit * Math.PI) * 0.25})`,
                  boxShadow: lit > 0 ? `0 0 ${18 * lit}px ${rgba(C.orange, 0.8 * lit)}` : undefined,
                }}
              >
                <Icon name={lit > 0.5 ? 'check' : perk.icon} size={22} color={lit > 0.5 ? '#fff' : C.orangeHi} />
              </div>
              <span style={{fontFamily: FONT.display, fontWeight: 600, fontSize: 22, color: C.text}}>{perk.text}</span>
            </div>
          );
        })}
      </div>
      {/* JOIN */}
      <div
        style={{
          position: 'absolute',
          left: JOIN_BTN.x - PANEL.x,
          top: JOIN_BTN.y - PANEL.y,
          width: JOIN_BTN.w,
          height: JOIN_BTN.h,
          transform: `scale(${joinPop * (1 - press * 0.05) * (1 + burst * 0.04)})`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: -10,
            borderRadius: 54,
            background: `radial-gradient(ellipse, ${rgba(C.orange, 0.5)} 0%, rgba(0,0,0,0) 70%)`,
            opacity: 0.5 + hover * 0.4 + burst * 0.5,
            filter: 'blur(10px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: JOIN_BTN.h / 2,
            overflow: 'hidden',
            background: `linear-gradient(135deg, ${C.orangeHi}, ${C.orange} 60%, ${C.orangeDeep})`,
            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.3), 0 14px 36px ${rgba(C.orange, 0.45)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            fontFamily: FONT.brand,
            fontWeight: 700,
            fontSize: 38,
            letterSpacing: 8,
            color: '#fff',
          }}
        >
          <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: hover * 0.12}} />
          {sweepT >= 0 && sweepT <= 1 ? (
            <div
              style={{
                position: 'absolute',
                top: -20,
                bottom: -20,
                width: 70,
                left: -100 + sweepT * (JOIN_BTN.w + 200),
                transform: 'skewX(-20deg)',
                background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))',
              }}
            />
          ) : null}
          {ripple > 0 && ripple < 1 ? (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: 460,
                height: 460,
                marginLeft: -230,
                marginTop: -230,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.35)',
                transform: `scale(${0.05 + ripple})`,
                opacity: 1 - ripple,
              }}
            />
          ) : null}
          <Star4 size={26} color="#fff" style={{position: 'relative'}} />
          <span style={{position: 'relative', marginRight: -8}}>{COPY.join}</span>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: JOIN_BTN.x - PANEL.x,
          width: JOIN_BTN.w,
          top: JOIN_BTN.y - PANEL.y + JOIN_BTN.h + 16,
          textAlign: 'center',
          fontFamily: FONT.mono,
          fontSize: 17,
          letterSpacing: 1,
          color: C.muted,
          ...item(5),
        }}
      >
        {COPY.joinHint}
      </div>
      <div style={{position: 'absolute', left: JOIN_BTN.x - PANEL.x + JOIN_BTN.w / 2, top: JOIN_BTN.y - PANEL.y + JOIN_BTN.h / 2}}>
        <Sparkles frame={f} start={T.joinClick + 2} x={0} y={0} radius={170} count={14} seed="join" size={18} life={34} color="#ffd2b0" />
      </div>
    </div>
  );
};

const CursorDemo: React.FC<{f: number}> = ({f}) => {
  if (f < 104 || f > 232) return null;
  const sub = {x: SUB_BTN.x + 40, y: SUB_BTN.y + 6};
  const join = {x: JOIN_BTN.x + JOIN_BTN.w / 2 + 30, y: JOIN_BTN.y + JOIN_BTN.h / 2 + 6};
  const cur = cursorAt(
    [
      {t: 104, x: 1500, y: 1120},
      {t: 122, x: sub.x, y: sub.y, ease: EASE.outSoft},
      {t: 132, x: sub.x, y: sub.y},
      {t: 176, x: join.x, y: join.y, ease: EASE.inOut},
      {t: 192, x: join.x, y: join.y},
      {t: 226, x: 1980, y: 1140, ease: EASE.in},
    ],
    f,
  );
  const hand = Math.max(kf(f, [T.subClick - 8, T.subClick - 3, T.subClick + 8, T.subClick + 14], [0, 1, 1, 0]), kf(f, [T.joinClick - 10, T.joinClick - 4, T.joinClick + 10, T.joinClick + 16], [0, 1, 1, 0]));
  const press = Math.max(kf(f, [T.subClick - 3, T.subClick, T.subClick + 5], [0, 1, 0]), kf(f, [T.joinClick - 3, T.joinClick, T.joinClick + 5], [0, 1, 0]));
  return (
    <>
      <ClickRing x={sub.x} y={sub.y} p={(f - T.subClick) / 14} color={rgba(C.orange, 0.9)} />
      <ClickRing x={join.x} y={join.y} p={(f - T.joinClick) / 14} color={rgba(C.orange, 0.9)} />
      <Cursor x={cur.x} y={cur.y} hand={hand} press={press} scale={1.35} opacity={kf(f, [104, 110, 220, 232], [0, 1, 1, 0])} />
    </>
  );
};
