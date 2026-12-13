import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {CHANNEL, VIDEOS} from '../config/channel';
import {Confetti, Sparkles} from '../fx/Particles';
import {Camera, type CamKey, Place, useCamera} from '../lib/camera';
import {clamp, EASE, kf, lerp} from '../lib/motion';
import {FONT, YT} from '../theme/tokens';
import {ChannelAvatar} from '../ui/Brand';
import {Pill} from '../ui/Button';
import {CP, cardRect, ChannelPage, joinRect, subscribeRect} from '../ui/ChannelPage';
import {cursorAt} from '../ui/Cursor';
import {Icon} from '../ui/Icon';
import {BROWSER_BAR_H, BrowserFrame, VIEWPORT} from '../ui/YouTubeChrome';
import {Callout, DotCanvas, FigmaCursor, FrameLabel, ORANGE, ORANGE_HI, SelectionBox} from './figma';
import {LogoDraw} from './LogoDraw';
import {JOIN_SHEET, JOIN_SHEET_BTN, JoinSheet, NOTIFY_MENU, NotifyMenu, YTVideoCard} from './youtube';

// 15-second end screen, SaaS-promo style: the real YouTube channel page on a
// Figma canvas → Subscribe → bell → Join → membership → the UI lifts off the
// page and snaps into the end-screen layout, which holds still (5 s) so
// YouTube's clickable end-screen elements can sit exactly on top.

export const END_FPS = 30;
export const END_DURATION = 450;

// ── world: the browser sits centred at world (0,0) ───────────────────
const P = (x: number, y: number) => ({x: x - VIEWPORT.w / 2, y: y - (VIEWPORT.h + BROWSER_BAR_H) / 2 + BROWSER_BAR_H});
const SUB0 = subscribeRect(0);
const SUB1 = subscribeRect(1);
const JOIN1 = joinRect(1);
const SUB_C = P(SUB0.x + SUB0.w / 2, SUB0.y + SUB0.h / 2);
const CHEVRON = P(SUB1.x + SUB1.w - 20, SUB1.y + SUB1.h / 2);
const JOIN_C = P(JOIN1.x + JOIN1.w / 2, JOIN1.y + JOIN1.h / 2);
const MENU_TL = P(SUB1.x, SUB1.y + SUB1.h + 6);
const ALL_ITEM = {x: MENU_TL.x + 70, y: MENU_TL.y + 8 + 22};
const SHEET_C = P(VIEWPORT.w / 2, VIEWPORT.h / 2);
const SHEET_TL = {x: SHEET_C.x - JOIN_SHEET.w / 2, y: SHEET_C.y - JOIN_SHEET.h / 2};
const SHEET_BTN_C = {x: SHEET_TL.x + JOIN_SHEET_BTN.x + JOIN_SHEET_BTN.w / 2, y: SHEET_TL.y + JOIN_SHEET_BTN.y + JOIN_SHEET_BTN.h / 2};

// transition camera: flat, zoom Z0 at world (0,0) → screen = page·Z0 + offset
const Z0 = 0.92;
const toScreen = (px: number, py: number) => ({x: (px - VIEWPORT.w / 2) * Z0 + 960, y: (py - 427) * Z0 + 540});

// ── final end-screen layout (screen px) ──────────────────────────────
const FINAL = {
  card: {x: 120, y: 500, w: 920, h: 250},
  avatar: {x: 160, y: 540, d: 170},
  name: {x: 366, y: 546, size: 40},
  meta: {x: 366, y: 600, size: 21},
  sub: {x: 366, y: 652, w: 140, h: 50},
  join: {x: 518, y: 652, w: 89, h: 50},
  v1: {x: 1220, y: 140, w: 560},
  v2: {x: 1220, y: 596, w: 560},
};

// ── timeline (frames, beats every 15 from frame 26) ──────────────────
const T = {
  logo: [0, 26],
  rise: [24, 46],
  load: [30, 50],
  subClick: 86,
  menuClick: 101,
  allClick: 116,
  joinClick: 161,
  sheetClick: 206,
  success: 221,
  close: 246,
  fly: 262,
  land: 296,
};

const CAM: CamKey[] = [
  {t: 0, x: 0, y: 0, zoom: Z0, persp: 2400},
  {t: 48, x: 0, y: 0, zoom: Z0},
  {t: 76, x: SUB_C.x, y: SUB_C.y, zoom: 2.3, ry: -5, ease: EASE.inOutStrong},
  {t: 100, x: SUB_C.x + 14, y: SUB_C.y + 40, zoom: 2.36, ry: -3, ease: EASE.inOut},
  {t: 126, x: SUB_C.x + 24, y: SUB_C.y + 46, zoom: 2.36, ry: -2, ease: EASE.linear},
  {t: 148, x: JOIN_C.x, y: JOIN_C.y, zoom: 2.3, ry: 4, ease: EASE.inOutStrong},
  {t: 161, x: JOIN_C.x + 6, y: JOIN_C.y + 4, zoom: 2.42, ry: 3, ease: EASE.linear},
  {t: 182, x: SHEET_C.x - 250, y: SHEET_C.y + 10, zoom: 1.32, ry: -3, ease: EASE.out},
  {t: 238, x: SHEET_C.x - 230, y: SHEET_C.y + 30, zoom: 1.4, ry: -2, ease: EASE.linear},
  {t: T.fly, x: 0, y: 0, zoom: Z0, ry: 0, ease: EASE.inOutStrong},
];

const CURSOR = [
  {t: 52, x: 380, y: 330},
  {t: 80, x: SUB_C.x + 8, y: SUB_C.y + 6, ease: EASE.outSoft},
  {t: 90, x: SUB_C.x + 8, y: SUB_C.y + 6},
  {t: 99, x: CHEVRON.x, y: CHEVRON.y + 4, ease: EASE.inOut},
  {t: 104, x: CHEVRON.x, y: CHEVRON.y + 4},
  {t: 113, x: ALL_ITEM.x, y: ALL_ITEM.y, ease: EASE.inOut},
  {t: 120, x: ALL_ITEM.x, y: ALL_ITEM.y},
  {t: 150, x: JOIN_C.x + 4, y: JOIN_C.y + 6, ease: EASE.inOut},
  {t: 165, x: JOIN_C.x + 4, y: JOIN_C.y + 6},
  {t: 180, x: JOIN_C.x + 140, y: JOIN_C.y + 160, ease: EASE.inOut},
  {t: 200, x: SHEET_BTN_C.x + 40, y: SHEET_BTN_C.y + 4, ease: EASE.inOut},
  {t: 212, x: SHEET_BTN_C.x + 40, y: SHEET_BTN_C.y + 4},
  {t: 246, x: SHEET_BTN_C.x + 260, y: SHEET_BTN_C.y + 160, ease: EASE.inOut},
];

const press = (f: number, at: number) => kf(f, [at - 3, at, at + 5], [0, 1, 0]);

export const EndScreen: React.FC = () => {
  const f = useCurrentFrame();
  const cam = useCamera(CAM);

  // ── page state
  const load = clamp((f - T.load[0]) / (T.load[1] - T.load[0]));
  const subOn = EASE.inOut(clamp((f - T.subClick - 2) / 9)) * (1 - EASE.inOut(clamp((f - 238) / 10)));
  const bellShake = f >= T.allClick + 2 && f < T.allClick + 34 ? Math.sin((f - T.allClick - 2) * 1.15) * Math.exp(-(f - T.allClick - 2) / 10) * 24 : 0;
  const menuOpen = f < T.allClick ? EASE.out(clamp((f - T.menuClick) / 8)) : 1 - EASE.in(clamp((f - T.allClick - 2) / 7));
  const morph = EASE.out(clamp((f - T.joinClick - 1) / 16));
  const sheetAppear = clamp((f - T.joinClick - 4) / 28);
  const sheetOut = EASE.in(clamp((f - T.close) / 10));
  const scrim = kf(f, [T.joinClick, T.joinClick + 12, T.close, T.close + 10], [0, 0.6, 0.6, 0]);
  const pageOut = EASE.inOut(clamp((f - T.fly) / 10));
  const rise = EASE.outSoft(clamp((f - T.rise[0]) / (T.rise[1] - T.rise[0])));

  // morph clip: Join button → sheet
  const jx = P(JOIN1.x, JOIN1.y);
  const clip = {
    l: lerp(jx.x - SHEET_TL.x, 0, morph),
    t: lerp(jx.y - SHEET_TL.y, 0, morph),
    w: lerp(JOIN1.w, JOIN_SHEET.w, morph),
    h: lerp(JOIN1.h, JOIN_SHEET.h, morph),
  };

  // ── cursor (world)
  const cur = cursorAt(CURSOR, f);
  const curPress = Math.max(press(f, T.subClick), press(f, T.menuClick), press(f, T.allClick), press(f, T.joinClick), press(f, T.sheetClick));
  const curOpacity = kf(f, [52, 58, 240, 250], [0, 1, 1, 0]);
  const k = 1 / cam(f).zoom; // keeps overlays at constant screen size

  return (
    <AbsoluteFill style={{background: '#0b0b0c', overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 50% 45% at 18% 12%, rgba(240,67,4,0.16) 0%, rgba(240,67,4,0) 70%), radial-gradient(ellipse 45% 40% at 88% 92%, rgba(240,67,4,0.12) 0%, rgba(240,67,4,0) 70%)`,
        }}
      />
      <Camera keys={CAM} id="es" frame={f} handheld={0} motionBlur={0.6}>
        <DotCanvas opacity={clamp(f / 12)} />
        {f < T.fly + 14 ? (
          <Place
            w={VIEWPORT.w}
            h={VIEWPORT.h + BROWSER_BAR_H}
            y={(1 - rise) * 640}
            rx={(1 - rise) * 26}
            flat
            style={{opacity: clamp(rise * 1.6) * (1 - pageOut), filter: pageOut > 0 ? `blur(${pageOut * 8}px)` : undefined}}
          >
            <FrameLabel x={0} y={0} text={`YouTube — ${CHANNEL.name}`} opacity={kf(f, [36, 44, 58, 64], [0, 1, 1, 0]) + kf(f, [248, 254, T.fly, T.fly + 4], [0, 1, 1, 0])} />
            <BrowserFrame url={`www.${CHANNEL.url}`} title={`${CHANNEL.name} - YouTube`}>
              <ChannelPage
                frame={f}
                load={load}
                subscribed={subOn}
                subHover={kf(f, [76, 81, 88, 92], [0, 1, 1, 0])}
                subPress={press(f, T.subClick)}
                subRipple={clamp((f - T.subClick) / 16) > 0 && clamp((f - T.subClick) / 16) < 1 ? clamp((f - T.subClick) / 16) : undefined}
                joinHover={kf(f, [146, 151, 160, 164], [0, 1, 1, 0])}
                joinPress={press(f, T.joinClick)}
                joinRipple={clamp((f - T.joinClick) / 14) > 0 && clamp((f - T.joinClick) / 14) < 1 ? clamp((f - T.joinClick) / 14) : undefined}
                joinOpacity={f >= T.joinClick + 2 && f < T.close + 10 ? 0 : 1}
                bellIcon={f >= T.allClick ? 'bellRing' : 'bell'}
                bellShake={bellShake}
              />
              <div style={{position: 'absolute', inset: 0, background: '#000', opacity: scrim}} />
            </BrowserFrame>
          </Place>
        ) : null}

        {/* bell menu */}
        {menuOpen > 0 ? (
          <Place x={MENU_TL.x} y={MENU_TL.y} z={2} w={NOTIFY_MENU.w} h={NOTIFY_MENU.h} anchor="topleft" flat>
            <NotifyMenu open={menuOpen} hover={kf(f, [108, 112], [0, 1])} press={press(f, T.allClick)} />
          </Place>
        ) : null}

        {/* membership sheet, grown out of the Join button */}
        {f > T.joinClick && f < T.close + 12 ? (
          <Place
            x={SHEET_TL.x}
            y={SHEET_TL.y}
            z={3}
            w={JOIN_SHEET.w}
            h={JOIN_SHEET.h}
            anchor="topleft"
            flat
            scale={1 - sheetOut * 0.08}
            style={{
              opacity: 1 - sheetOut,
              clipPath: morph < 1 ? `inset(${clip.t}px ${JOIN_SHEET.w - clip.l - clip.w}px ${JOIN_SHEET.h - clip.t - clip.h}px ${clip.l}px round 18px)` : undefined,
            }}
          >
            <JoinSheet
              appear={sheetAppear}
              hover={kf(f, [196, 201, 206, 210], [0, 1, 1, 0])}
              press={press(f, T.sheetClick)}
              ripple={clamp((f - T.sheetClick) / 14) > 0 && clamp((f - T.sheetClick) / 14) < 1 ? clamp((f - T.sheetClick) / 14) : undefined}
              loading={clamp((f - T.sheetClick - 1) / 8)}
              spin={f - T.sheetClick}
              success={clamp((f - T.success) / 16)}
            />
            <Confetti frame={f} start={T.success + 1} x={JOIN_SHEET.w / 2} y={290} count={80} power={30} seed="es-sheet" size={0.7} life={50} gravity={0.6} colors={[ORANGE, ORANGE_HI, '#ffd2b0', '#ffffff', '#ffb347']} />
          </Place>
        ) : null}

        {/* Figma selections (constant on-screen size) */}
        <SelBox f={f} from={62} to={92} rect={{...P(SUB0.x, SUB0.y), w: SUB0.w, h: SUB0.h}} name="Subscribe" dims={`${SUB0.w} × ${SUB0.h}`} k={k} radius={18} />
        <SelBox f={f} from={134} to={164} rect={{...P(JOIN1.x, JOIN1.y), w: JOIN1.w, h: JOIN1.h}} name="Join" dims={`${JOIN1.w} × ${JOIN1.h}`} k={k} radius={18} />
        <SelBox f={f} from={176} to={204} rect={{...SHEET_TL, w: JOIN_SHEET.w, h: JOIN_SHEET.h}} name="Membership / Join" dims={`${JOIN_SHEET.w} × ${JOIN_SHEET.h}`} k={k} radius={16} />

        {f >= 52 && f < 252 ? (
          <Place x={0} y={0} z={20} w={0} h={0}>
            <div style={{position: 'absolute', left: 0, top: 0, transform: `scale(${k})`, transformOrigin: '0 0'}}>
              <FigmaCursor x={cur.x / k} y={cur.y / k} label="You" press={curPress} opacity={curOpacity} />
            </div>
          </Place>
        ) : null}
      </Camera>

      {/* intro: the real logo draws itself, then flies into the page avatar */}
      <LogoIntro f={f} />

      {/* SaaS step callouts */}
      <Callout f={f} start={64} end={100} step="01" title="Subscribe" />
      <Callout f={f} start={102} end={142} step="02" title="Turn on notifications" />
      <Callout f={f} start={150} end={246} step="03" title="Join the membership" done={clamp((f - T.success) / 4)} />

      {/* end-screen layout: the UI lifts off the page and snaps into place */}
      {f >= T.fly ? <EndLayout f={f} /> : null}

      <AbsoluteFill style={{background: '#000', opacity: clamp((f - 442) / 8), pointerEvents: 'none'}} />
      <Audio src={staticFile('audio/endscreen-mix.wav')} />
    </AbsoluteFill>
  );
};

// ── pieces ───────────────────────────────────────────────────────────

const SelBox: React.FC<{
  f: number;
  from: number;
  to: number;
  rect: {x: number; y: number; w: number; h: number};
  name: string;
  dims: string;
  k: number;
  radius?: number;
}> = ({f, from, to, rect, name, dims, k, radius = 0}) => {
  const p = Math.min(clamp((f - from) / 8), 1 - clamp((f - (to - 6)) / 6));
  if (f < from || f > to) return null;
  // draw at screen scale: shrink the overlay's own coordinate system by k
  return (
    <Place x={0} y={0} z={10} w={0} h={0}>
      <div style={{position: 'absolute', left: 0, top: 0, transform: `scale(${k})`, transformOrigin: '0 0'}}>
        <SelectionBox x={rect.x / k} y={rect.y / k} w={rect.w / k} h={rect.h / k} p={p} name={name} dims={dims} radius={radius / k} />
      </div>
    </Place>
  );
};

const LogoIntro: React.FC<{f: number}> = ({f}) => {
  if (f > 52) return null;
  const cloud = EASE.inOut(clamp(f / 20));
  const glyph = EASE.out(clamp((f - 16) / 10));
  const fly = EASE.inOutStrong(clamp((f - 28) / 18));
  // avatar on screen once the camera is flat at Z0
  const av = toScreen(CP.avatar.x, CP.avatar.y);
  const avD = CP.avatar.size * Z0;
  const size = lerp(300, avD, fly);
  const x = lerp(960 - 150, av.x, fly);
  const y = lerp(380 - 150, av.y, fly);
  const fadeOut = clamp((f - 46) / 5);
  const word = EASE.out(clamp((f - 6) / 12)) * (1 - EASE.in(clamp((f - 19) / 8)));
  return (
    <>
      <div style={{position: 'absolute', left: x, top: y, opacity: 1 - fadeOut}}>
        <LogoDraw size={size} cloud={cloud} glyph={glyph} glow={0.45 * (1 - fly)} id="es-intro" />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 560,
          textAlign: 'center',
          opacity: word,
          transform: `translateY(${(1 - word) * 18}px)`,
        }}
      >
        <div style={{fontFamily: FONT.brand, fontWeight: 700, fontSize: 58, letterSpacing: 16, color: '#f2f2f3', marginLeft: 16}}>
          {CHANNEL.name.toUpperCase()}
        </div>
        <div style={{fontFamily: FONT.brand, fontWeight: 600, fontSize: 22, letterSpacing: 9, color: '#a1a1aa', marginTop: 10, marginLeft: 9}}>
          BUILD. SOLVE. <span style={{color: ORANGE}}>DEPLOY.</span>
        </div>
      </div>
    </>
  );
};

/** Flies an element designed at its final size from a source rect (scaled) to its final rect. */
const Fly: React.FC<{
  f: number;
  start: number;
  dur: number;
  from: {x: number; y: number; s: number};
  to: {x: number; y: number};
  arc?: number;
  children: React.ReactNode;
}> = ({f, start, dur, from, to, arc = 0, children}) => {
  const p = EASE.inOutStrong(clamp((f - start) / dur));
  const x = lerp(from.x, to.x, p);
  const y = lerp(from.y, to.y, p) - Math.sin(p * Math.PI) * arc;
  const s = lerp(from.s, 1, p);
  return <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: '0 0'}}>{children}</div>;
};

const EndLayout: React.FC<{f: number}> = ({f}) => {
  const L = FINAL;
  const t = T.fly;
  const av = toScreen(CP.avatar.x, CP.avatar.y);
  const nm = toScreen(CP.textX, 282);
  const mt = toScreen(CP.textX, 334);
  const sb = toScreen(SUB0.x, SUB0.y);
  const jn = toScreen(joinRect(0).x, joinRect(0).y);
  const c1 = toScreen(cardRect(0).x, cardRect(0).y);
  const c2 = toScreen(cardRect(1).x, cardRect(1).y);
  const card = EASE.out(clamp((f - t - 14) / 18));
  const head = (d: number) => EASE.out(clamp((f - t - d) / 14));
  const meta = clamp((f - t - 30) / 12);
  const ring = (f - t) * 1.4;
  const hold = f >= T.land;
  const pulse = hold ? ((f - T.land - 10) % 60) / 60 : -1;
  const sweep = hold ? ((f - T.land - 40) % 60) / 24 : -1;
  const dragCursor = Math.min(clamp((f - t + 6) / 6), 1 - clamp((f - t - 34) / 8));
  const c1p = EASE.inOutStrong(clamp((f - t) / 28));
  const c1x = lerp(c1.x, L.v1.x, c1p);
  const c1y = lerp(c1.y, L.v1.y, c1p) - Math.sin(c1p * Math.PI) * 60;
  const select = Math.min(clamp((f - T.land + 2) / 6), 1 - clamp((f - T.land - 18) / 8));

  return (
    <AbsoluteFill>
      <FrameLabel x={60} y={52} text="End screen — 1920 × 1080" opacity={kf(f, [t + 4, t + 10, T.land + 6, T.land + 14], [0, 1, 1, 0])} size={16} />

      {/* headline block */}
      <div style={{position: 'absolute', left: 120, top: 146, fontFamily: FONT.brand, fontWeight: 600, fontSize: 22, letterSpacing: 6, color: ORANGE, opacity: head(14), transform: `translateY(${(1 - head(14)) * 12}px)`}}>
        {CHANNEL.name.toUpperCase()}
      </div>
      {['Thanks for', 'watching'].map((line, i) => (
        <div key={line} style={{position: 'absolute', left: 116, top: 186 + i * 102, overflow: 'hidden', paddingBottom: 8}}>
          <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: 98, letterSpacing: -3.5, lineHeight: 1, color: '#f4f4f5', transform: `translateY(${(1 - head(16 + i * 4)) * 110}%)`}}>
            {line}
            {i === 1 ? <span style={{color: ORANGE}}>.</span> : null}
          </div>
        </div>
      ))}
      <div style={{position: 'absolute', left: 120, top: 418, fontFamily: FONT.display, fontWeight: 500, fontSize: 30, color: '#a1a1aa', opacity: head(26), transform: `translateY(${(1 - head(26)) * 12}px)`}}>
        Subscribe &amp; join the membership for more.
      </div>

      {/* channel card */}
      <div
        style={{
          position: 'absolute',
          left: L.card.x,
          top: L.card.y,
          width: L.card.w,
          height: L.card.h,
          borderRadius: 28,
          background: `linear-gradient(100deg, rgba(240,67,4,0.10) 0%, #151517 38%)`,
          boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.08), 0 30px 80px rgba(0,0,0,0.5)`,
          opacity: card,
          transform: `scale(${0.96 + card * 0.04})`,
        }}
      />
      {/* orbit ring around the avatar (Subscribe element goes here) */}
      {hold || f > t + 24 ? (
        <svg width={L.avatar.d + 60} height={L.avatar.d + 60} style={{position: 'absolute', left: L.avatar.x - 30, top: L.avatar.y - 30, overflow: 'visible', opacity: clamp((f - t - 24) / 10)}}>
          <g transform={`rotate(${ring - 90} ${(L.avatar.d + 60) / 2} ${(L.avatar.d + 60) / 2})`}>
            <circle
              cx={(L.avatar.d + 60) / 2}
              cy={(L.avatar.d + 60) / 2}
              r={L.avatar.d / 2 + 14}
              fill="none"
              stroke={ORANGE}
              strokeWidth={4}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="0.6 1"
              style={{filter: `drop-shadow(0 0 8px ${ORANGE})`}}
            />
          </g>
        </svg>
      ) : null}
      <Fly f={f} start={t + 2} dur={28} from={{x: av.x, y: av.y, s: (CP.avatar.size * Z0) / L.avatar.d}} to={{x: L.avatar.x, y: L.avatar.y}} arc={40}>
        <ChannelAvatar size={L.avatar.d} style={{boxShadow: '0 20px 50px rgba(0,0,0,0.6)'}} />
      </Fly>
      <Fly f={f} start={t + 4} dur={28} from={{x: nm.x, y: nm.y, s: (36 * Z0) / L.name.size}} to={{x: L.name.x, y: L.name.y}} arc={30}>
        <div style={{fontFamily: FONT.display, fontWeight: 800, fontSize: L.name.size, letterSpacing: -0.5, color: YT.text, whiteSpace: 'nowrap', lineHeight: 1.2}}>
          {CHANNEL.name}
        </div>
      </Fly>
      <Fly f={f} start={t + 6} dur={28} from={{x: mt.x, y: mt.y, s: (14 * Z0) / L.meta.size}} to={{x: L.meta.x, y: L.meta.y}} arc={24}>
        <div style={{fontFamily: FONT.ui, fontSize: L.meta.size, color: YT.text2, whiteSpace: 'nowrap'}}>
          <span style={{color: YT.text, fontWeight: 500}}>{CHANNEL.handle}</span> • {CHANNEL.subscribers} • {CHANNEL.videoCount}
        </div>
      </Fly>
      <Fly f={f} start={t + 8} dur={28} from={{x: sb.x, y: sb.y, s: (SUB0.h * Z0) / L.sub.h}} to={{x: L.sub.x, y: L.sub.y}} arc={20}>
        <div style={{position: 'relative'}}>
          {pulse >= 0 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: L.sub.h / 2,
                boxShadow: `0 0 0 ${EASE.out(pulse) * 14}px rgba(240,67,4,${0.45 * (1 - pulse)}), 0 0 ${24 * (1 - pulse)}px rgba(240,67,4,${0.5 * (1 - pulse)})`,
              }}
            />
          ) : null}
          <Pill label="Subscribe" variant="white" height={L.sub.h} fontSize={20} padX={26} width={L.sub.w} />
        </div>
      </Fly>
      <Fly f={f} start={t + 10} dur={28} from={{x: jn.x, y: jn.y, s: (joinRect(0).h * Z0) / L.join.h}} to={{x: L.join.x, y: L.join.y}} arc={20}>
        <div style={{position: 'relative'}}>
          <div style={{position: 'absolute', inset: -2, borderRadius: 30, background: `linear-gradient(135deg, ${ORANGE_HI}, ${ORANGE})`, opacity: clamp((f - T.land) / 10)}} />
          <div style={{position: 'relative', borderRadius: 28, overflow: 'hidden'}}>
            <Pill label="Join" variant="tonal" height={L.join.h} fontSize={20} padX={24} width={L.join.w} style={{background: '#1f1f22'}} />
            {sweep >= 0 && sweep <= 1 ? (
              <div style={{position: 'absolute', top: -10, bottom: -10, width: 34, left: -50 + sweep * 180, transform: 'skewX(-20deg)', background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.35), rgba(255,255,255,0))'}} />
            ) : null}
          </div>
        </div>
      </Fly>
      {/* member perks */}
      <div style={{position: 'absolute', left: 120, top: 790, display: 'flex', gap: 14}}>
        {['Loyalty badges', 'Custom emoji', 'Members-only videos'].map((p, i) => {
          const q = EASE.outBack(clamp((f - t - 30 - i * 4) / 12));
          return (
            <div
              key={p}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                height: 48,
                padding: '0 18px 0 12px',
                borderRadius: 24,
                background: 'rgba(255,255,255,0.05)',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
                fontFamily: FONT.display,
                fontWeight: 600,
                fontSize: 19,
                color: '#e4e4e7',
                opacity: clamp(q * 2),
                transform: `scale(${0.8 + q * 0.2})`,
              }}
            >
              <div style={{width: 26, height: 26, borderRadius: 13, background: ORANGE, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="check" size={17} color="#fff" />
              </div>
              {p}
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 120, top: 862, fontFamily: FONT.mono, fontSize: 17, color: '#71717a', opacity: head(40)}}>
        Tap JOIN under the video to become a member
      </div>

      {/* video cards (YouTube video elements go over the thumbnails) */}
      {[
        {label: 'WATCH NEXT', box: L.v1, src: c1, i: 0, d: 0},
        {label: 'LATEST UPLOAD', box: L.v2, src: c2, i: 1, d: 4},
      ].map(({label, box, src, i, d}) => (
        <React.Fragment key={label}>
          <div style={{position: 'absolute', left: box.x, top: box.y - 38, display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT.brand, fontWeight: 700, fontSize: 20, letterSpacing: 5, color: '#e4e4e7', opacity: head(22 + d), transform: `translateX(${(1 - head(22 + d)) * -14}px)`}}>
            <div style={{width: 5, height: 18, borderRadius: 2, background: ORANGE}} />
            {label}
          </div>
          <Fly f={f} start={t + d} dur={28} from={{x: src.x, y: src.y, s: (cardRect(i).w * Z0) / box.w}} to={{x: box.x, y: box.y}} arc={60}>
            <YTVideoCard v={VIDEOS[i]} index={i} width={box.w} meta={meta} />
          </Fly>
        </React.Fragment>
      ))}

      {/* landing: Figma selection on the new layout */}
      <SelectionBox x={L.card.x} y={L.card.y} w={L.card.w} h={L.card.h} p={select} name="Channel card" dims={`${L.card.w} × ${L.card.h}`} radius={28} />
      <SelectionBox x={L.v1.x} y={L.v1.y} w={L.v1.w} h={L.v1.w * (9 / 16)} p={select} dims="560 × 315" radius={14} />

      {/* a second collaborator drags the first card into place */}
      {dragCursor > 0 ? <FigmaCursor x={c1x + 120} y={c1y + 80} label={CHANNEL.name} color="#f4f4f5" textColor="#111" press={kf(f, [t - 2, t + 2, t + 26, t + 30], [0, 1, 1, 0])} opacity={dragCursor} /> : null}

      <div style={{position: 'absolute', left: L.avatar.x + L.avatar.d / 2, top: L.avatar.y + L.avatar.d / 2}}>
        <Sparkles frame={f} start={T.land} x={0} y={0} radius={130} count={10} seed="es-land" size={14} life={26} color="#ffd2b0" />
      </div>
    </AbsoluteFill>
  );
};
