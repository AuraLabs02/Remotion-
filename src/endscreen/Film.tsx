import React from 'react';
import {Img, staticFile} from 'remotion';
import {LogoShape} from './Logo';
import {at, clamp, EASE, mix, type Rect} from './motion';
import {PERKS} from './perks';
import {END, END_LABEL, H, PRESS, scene, type Scene, SHEET_IN, TL, W} from './scene';
import {blend, GREY, PillShape, SubscribePill} from './yt/Buttons';
import {Banner, Community, Guide, HeaderText, Masthead, PopularShelf, STEADY, Tabs} from './yt/ChannelPage';
import {Icon} from './yt/Icon';
import {ICON_PATHS, NAME} from './yt/paths';
import {T, textWidth} from './yt/T';
import {G, HOT, ORANGE, YT} from './yt/tokens';

// Everything that moves is placed inside SVG or by a transform. CSS left/top and
// width/height are rounded to whole pixels by the browser, which makes slow moves
// tick instead of glide.

const FULL: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: W, height: H};
const Layer: React.FC<{children: React.ReactNode; opacity?: number}> = ({children, opacity}) =>
  opacity !== undefined && opacity <= 0 ? null : (
    <svg width={W} height={H} style={{...FULL, overflow: 'visible', opacity}}>
      {children}
    </svg>
  );
const inset = (r: Rect) => `inset(${r.y}px ${W - r.x - r.w}px ${H - r.y - r.h}px ${r.x}px round ${r.r}px)`;

/** Orange studio backdrop. The second plate is the same set with the lamp turned up. */
const Stage: React.FC<{glow: number; zoom: number}> = ({glow, zoom}) => (
  <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`}}>
    <Img src={staticFile('endscreen/stage.png')} style={FULL} />
    {/* stays loaded, but costs nothing while the lamp is at rest */}
    <Img src={staticFile('endscreen/stage-lit.png')} style={{...FULL, opacity: 0.75 * glow, visibility: glow > 0.002 ? 'visible' : 'hidden'}} />
  </div>
);

/** Warm shadow a card throws on the backdrop: further away and softer as the card lifts. */
const Shadow: React.FC<{r: Rect; lift: number}> = ({r, lift}) => {
  const l = clamp(lift);
  return (
    <div
      style={{
        position: 'absolute',
        left: r.x,
        top: r.y,
        width: r.w,
        height: r.h,
        borderRadius: r.r,
        boxShadow: `0 ${70 + 50 * l}px ${130 + 70 * l}px -20px rgba(70,10,0,${0.55 - 0.08 * l}), 0 ${24 + 16 * l}px ${60 + 30 * l}px -10px rgba(70,10,0,${0.35 - 0.1 * l}), 0 4px 14px rgba(70,10,0,${0.25 * (1 - 0.7 * l)})`,
      }}
    />
  );
};

/** Dark card with a thin edge of light from the lamp, top left. */
const Card: React.FC<{id: string; r: Rect; edge?: number; children?: React.ReactNode}> = ({id, r, edge = 1, children}) => (
  <>
    <Layer>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={r.r} fill={YT.page} />
    </Layer>
    {children ? <div style={{...FULL, clipPath: inset(r)}}>{children}</div> : null}
    <Layer opacity={edge}>
      <defs>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#ffbe8c" stopOpacity="0.55" />
          <stop offset="0.26" stopColor="#ff965a" stopOpacity="0.1" />
          <stop offset="0.55" stopColor="#ff965a" stopOpacity="0" />
          <stop offset="1" stopColor="#ff783c" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <rect x={r.x + 0.75} y={r.y + 0.75} width={r.w - 1.5} height={r.h - 1.5} rx={Math.max(0, r.r - 0.75)} fill="none" stroke={`url(#${id}-edge)`} strokeWidth={1.5} />
    </Layer>
  </>
);

const SHADE = 'linear-gradient(180deg, rgba(0,0,0,0.95) 545px, rgba(0,0,0,0.72) 600px, rgba(0,0,0,0.42) 700px, rgba(0,0,0,0.16) 770px)';

/** The real channel page, seen through the card. */
const Page: React.FC<{s: Scene}> = ({s}) => {
  const {t, cam, push} = s;
  const show = (i: number) => at(t, TL.pull + 0.05 + i * 0.03, 0.6, EASE.soft);
  const away = 1 - at(t, TL.push - 0.05, 0.5, EASE.soft);
  const leave = 1 - at(t, TL.sheet, 0.26, EASE.soft);
  const layer = (o: number, node: React.ReactNode) => (o <= 0.001 ? null : <div style={{position: 'absolute', inset: 0, opacity: o}}>{node}</div>);
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1440, height: 900, transformOrigin: '0 0', transform: `translate(${cam.ox}px, ${cam.oy}px) scale(${cam.s})`}}>
      {layer(show(5) * away, <Guide />)}
      {layer(show(2) * away, <Banner />)}
      {layer(show(5) * away, <Masthead />)}
      {layer(show(4) * away, <Tabs />)}
      {layer(
        show(6) * away,
        // the shelf falls into shade so the header stays the subject
        <div style={{position: 'absolute', left: 0, top: 0, width: 1440, height: 900, WebkitMaskImage: SHADE, maskImage: SHADE}}>
          <PopularShelf count={5} />
        </div>,
      )}
      {layer(show(2) * leave, <HeaderText descWidth={mix(555.8, 304, push)} descOpacity={mix(1, 0.45, s.focus)} linkOpacity={away} />)}
      {layer(show(3) * away, <Community />)}
      {layer(
        show(3) * leave,
        <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${G.subscribe.x}px, ${s.btnY}px)`}}>
          <SubscribePill subscribed={clamp(s.subbed, 0, 1.06)} fill={s.subFill} settle={s.subSettle} hover={s.subHover} press={s.subPress} bell={s.bell} />
        </div>,
      )}
    </div>
  );
};

/** The Join button: grey pill on the page, main button on the card, orange once pressed. */
const Join: React.FC<{s: Scene}> = ({s}) => {
  const {t, join: r, sheet, end, confirmed, joinFill} = s;
  const grey: [string, string] = [blend(GREY[0], '#3f3f3f', s.joinHover), blend(GREY[1], '#3f3f3f', s.joinHover)];
  const light = blend('#f1f1f1', '#0f0f0f', clamp(joinFill * 1.6 - 0.3));
  const k = mix(mix(s.cam.s / s.drift, 2.7, sheet), END.pills.k, end) * s.drift;
  const press = 1 - 0.05 * Math.max(s.joinPress, s.confirmPress * 0.5) + 0.045 * s.nudge[1];
  // “Join” → check mark → “Join membership”, strictly one after the other
  const first = t < TL.end + 0.2;
  const label = first ? 1 - clamp(confirmed * 2.2) : at(t, TL.end + 0.3, 0.28, EASE.soft);
  const check = clamp(confirmed * 1.8 - 0.8) * (1 - at(t, TL.end + 0.13, 0.18, EASE.soft));
  const text = first ? 'Join' : END_LABEL;
  const w = 30 + textWidth(text, 14, 500);
  const ink = first ? light : '#ffffff';
  const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2];
  const pill =
    confirmed > 0
      ? {from: ['#f1f1f1', '#f1f1f1'] as [string, string], flood: {to: HOT, k: confirmed, ...PRESS.confirm}}
      : {from: grey, flood: {to: ['#f1f1f1', '#f1f1f1'] as [string, string], k: joinFill, ...PRESS.join}};
  return (
    <div style={{...FULL, opacity: at(t, TL.pull + 0.14, 0.6, EASE.soft), transformOrigin: `${cx}px ${cy}px`, transform: press === 1 ? undefined : `scale(${press})`}}>
      <Layer>
        <g transform={`translate(${r.x} ${r.y})`}>
          <PillShape id="join" w={r.w} h={r.h} {...pill} />
        </g>
      </Layer>
      {label > 0 ? (
        <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${cx}px, ${cy}px) scale(${k})`, opacity: label}}>
          <Icon name="joinStar" color={ink} x={-w / 2} y={-12} />
          <T x={-w / 2 + 30} y={5} weight={500} color={ink}>
            {text}
          </T>
        </div>
      ) : null}
      {check > 0 ? (
        <Layer opacity={check}>
          <g transform={`translate(${cx} ${cy}) scale(${k * mix(0.7, 1.15, confirmed)}) translate(-12 -12)`} fill="#fff">
            <path d={ICON_PATHS.check[0]} />
          </g>
        </Layer>
      ) : null}
    </div>
  );
};

const Perks: React.FC<{s: Scene}> = ({s}) => {
  const {t, drift, mid} = s;
  const X = (x: number) => mid.x + (x - mid.x) * drift;
  const Y = (y: number) => mid.y + (y - mid.y) * drift;
  const out = 1 - at(t, TL.end - 0.05, 0.26, EASE.soft);
  if (t < TL.sheet || out <= 0) return null;
  const size = SHEET_IN.perkSize;
  const icon = 52;
  const gap = 32;
  const w = icon + gap + Math.max(...PERKS.map((p) => textWidth(p.text, size)));
  const sub = at(t, TL.sheet + 0.38, 0.75, EASE.out);
  return (
    <div style={{opacity: out}}>
      <T x={X(960)} y={Y(SHEET_IN.sub + (1 - sub) * 24)} size={SHEET_IN.subSize * drift} align="center" color={YT.text} opacity={clamp(sub * 1.2)}>
        Channel membership
      </T>
      {PERKS.map((p, i) => {
        const k = at(t, TL.perks[i], 0.8, EASE.out);
        const y = SHEET_IN.perks + i * SHEET_IN.perkGap + (1 - k) * 40;
        return (
          <React.Fragment key={p.text}>
            <Icon name={p.icon} size={icon * drift} color={ORANGE} x={X(960 - w / 2)} y={Y(y)} opacity={clamp(k * 1.2)} />
            <T x={X(960 - w / 2 + icon + gap)} y={Y(y + 41)} size={size * drift} opacity={clamp(k * 1.2)}>
              {p.text}
            </T>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** How bright the stand-in thumbnails are. */
const PREVIEW = 0.5;

/** The two cards YouTube's own video links sit on. */
const Slots: React.FC<{s: Scene}> = ({s}) => {
  if (s.t < TL.end) return null;
  const c = s.card;
  const shade = 1 - at(s.t, TL.end + 0.75, 0.5, EASE.soft);
  return (
    <>
      {s.slots.map((r, i) => {
        const p = {x: r.x + END.inset, y: r.y + END.inset, w: r.w - 2 * END.inset, h: r.h - 2 * END.inset};
        return (
          <React.Fragment key={i}>
            <div style={{opacity: at(s.t, TL.end + 0.45, 0.6, EASE.soft)}}>
              <Shadow r={r} lift={s.lift} />
            </div>
            <Card id={`slot${i}`} r={r}>
              <Layer>
                <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={18} fill="#1a1a1c" />
              </Layer>
              {/* the channel's two most watched videos, held back; YouTube's own links cover them */}
              <div style={{...FULL, clipPath: inset({...p, r: 18}), opacity: PREVIEW * at(s.t, TL.end + 0.45 + i * 0.07, 0.7, EASE.soft)}}>
                <Img src={staticFile(`brand/popular/${2 - i}.jpg`)} style={{position: 'absolute', left: 0, top: 0, width: p.w, height: p.h, transform: `translate(${p.x}px, ${p.y}px)`, filter: 'saturate(0.8)', ...STEADY}} />
              </div>
              {/* neutral shade from the main card while it still overlaps */}
              {shade > 0 ? <div style={{position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: c.r, boxShadow: '0 0 70px rgba(0,0,0,0.6)', opacity: shade}} /> : null}
            </Card>
          </React.Fragment>
        );
      })}
    </>
  );
};

const EndSubscribe: React.FC<{s: Scene}> = ({s}) => {
  const {join, endSub: r} = s;
  // nothing to draw until it really comes out from under the orange pill
  if (s.t < TL.end || r.x > join.x - 0.5) return null;
  const n = 1 + 0.045 * s.nudge[0];
  return (
    // never drawn underneath the orange pill's straight edges, so no pale rim can show there
    <div style={{...FULL, clipPath: `inset(-40px ${W - join.x - join.h / 2}px -40px -40px)`}}>
      <div style={{...FULL, transformOrigin: `${r.x + r.w / 2}px ${r.y + r.h / 2}px`, transform: n === 1 ? undefined : `scale(${n})`}}>
        <div style={{position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${r.x}px, ${r.y}px) scale(${r.h / 40})`}}>
          <SubscribePill id="endsub" label={s.endSubLabel} />
        </div>
      </div>
    </div>
  );
};

const POINTER = 'M5.2 3.4v15.7c0 .5.6.75.95.4l3.55-3.45 2.35 5.45c.12.28.45.41.73.29l1.75-.76a.55.55 0 0 0 .29-.72l-2.32-5.36h4.95c.5 0 .74-.6.39-.95L6.14 3a.55.55 0 0 0-.94.4Z';

const Pointer: React.FC<{s: Scene}> = ({s}) => {
  const {x, y, press, opacity} = s.pointer;
  if (opacity <= 0) return null;
  return (
    <svg width={1} height={1} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.4))'}}>
      <g transform={`translate(${x} ${y}) scale(${(80 / 24) * (1 - press * 0.14)}) translate(-4.6 -2.6)`}>
        <path d={POINTER} fill="#fff" stroke="#101012" strokeWidth="1" strokeLinejoin="round" paintOrder="stroke" />
      </g>
    </svg>
  );
};

export const Film: React.FC<{t: number}> = ({t}) => {
  const s = scene(t);
  const {card, avatar, name} = s;
  const tilted = Math.abs(s.tilt.x) + Math.abs(s.tilt.y) > 0.001;
  const pivot = `${s.mid.x}px ${s.mid.y}px`;
  return (
    <div style={{...FULL, overflow: 'hidden', background: YT.page}}>
      <Stage glow={s.glow} zoom={s.stage} />
      <div style={{...FULL, transformOrigin: pivot, transform: tilted ? `perspective(2600px) rotateX(${s.tilt.x}deg) rotateY(${s.tilt.y}deg)` : undefined}}>
        {/* CSS boxes snap to whole pixels, so the shadow gets the drift as a transform; it has no detail to soften */}
        <div style={{...FULL, transformOrigin: pivot, transform: s.drift === 1 ? undefined : `scale(${s.drift})`}}>
          <Shadow r={s.rest} lift={s.lift} />
        </div>
        <Slots s={s} />
        <Card id="main" r={card} edge={at(t, TL.pull + 0.5, 0.5, EASE.soft)}>
          {t >= TL.pull && t < TL.sheet + 0.5 ? <Page s={s} /> : null}
        </Card>
        <Perks s={s} />
        <Layer>
          <circle cx={avatar.cx} cy={avatar.cy} r={avatar.d / 2} fill="#080808" opacity={s.disc} />
          <g transform={`translate(${avatar.cx - avatar.d / 2} ${avatar.cy - avatar.d / 2}) scale(${avatar.d / 900})`}>
            <LogoShape draw={t < TL.pull ? s.draw : undefined} id="film" />
          </g>
          <g transform={`translate(${name.cx - (G.name.w * name.k) / 2} ${name.y}) scale(${name.k})`} opacity={at(t, TL.pull + 0.11, 0.6, EASE.soft)}>
            <path d={NAME.d} fill={YT.text} fillRule="evenodd" />
          </g>
        </Layer>
        <EndSubscribe s={s} />
        <Join s={s} />
        <Pointer s={s} />
      </div>
    </div>
  );
};
