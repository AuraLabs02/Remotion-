// The film as pure geometry: scene(t) says where everything is at time t.
// The picture, the motion-blur sampler and the sound design all read from here,
// so they can never drift apart.
//
// One idea: a single dark card that never leaves the screen. It is the black
// frame around the logo, then the YouTube page, then the channel header, then
// the membership card, and finally it splits into the three cards of the end
// screen. Logo, name and Join button travel through all of it.
import {PEN, penAt} from './Logo';
import {at, centred, clamp, EASE, mix, mixRect, pulse, type Rect, spring, swing} from './motion';
import {subscribeWidth} from './yt/Buttons';
import {textWidth} from './yt/T';
import {G, PAGE} from './yt/tokens';

export const W = 1920;
export const H = 1080;
export const SECONDS = 15;

/** Beats, in seconds. */
export const TL = {
  /** the line arrives and draws the cloud, then the code glyph */
  pen: 0.03,
  penDur: 1.36,
  glyph: [0.76, 0.86, 0.96],
  glyphDur: 0.42,
  /** logo → avatar: pull back to the whole channel page */
  pull: 1.34,
  pullDur: 1.66,
  /** page → channel header */
  push: 3.25,
  pushDur: 1.02,
  subHover: 4.12,
  subClick: 4.43,
  joinHover: 5.06,
  joinClick: 5.36,
  /** header → membership card */
  sheet: 5.46,
  sheetDur: 1.1,
  perks: [5.94, 6.06, 6.18],
  confirm: 8.2,
  /** membership card → end screen */
  end: 8.65,
  endDur: 1.15,
  /** one quiet nudge on the buttons while the end screen holds */
  nudge: 11.7,
};

type Pt = {x: number; y: number};
type Cam = {s: number; ox: number; oy: number};
const camAt = (s: number, page: Pt, screen: Pt): Cam => ({s, ox: screen.x - page.x * s, oy: screen.y - page.y * s});

// ── how the page is framed ──────────────────────────────────────────
const AV = {x: G.avatar.x + 80, y: G.avatar.y + 80};
export const LOGO_SIZE = 900;
// the artwork sits a little high in its square, so centre it optically
const LOGO_AT = {x: 964, y: 582};
const CAM_LOGO = camAt(LOGO_SIZE / 160, AV, LOGO_AT);
/** Visible part of the page when the whole of it is shown. */
const VIEW = {x: 0, y: -12, w: PAGE.w, h: 834};
const CAM_PAGE = camAt(1.07, {x: VIEW.w / 2, y: VIEW.y + VIEW.h / 2}, {x: 960, y: 540});
/** Part of the page the header card shows. */
export const HEAD = {x: 269, y: 216, w: 600, h: 240};
/** Where the pointer presses each button (fractions of the button); colour spreads from there. */
export const PRESS = {join: {x: 0.86, y: 0.68}, confirm: {x: 0.65, y: 0.6}};
/** With the link row gone the header closes up: buttons and avatar rise by this much (page units). */
export const LIFT = {buttons: 22, avatar: 6.5};
const CAM_HEAD = camAt(2.6, {x: HEAD.x + HEAD.w / 2, y: HEAD.y + HEAD.h / 2}, {x: 960, y: 540});

/** Zoom that feels even: scale eases in log space around the point both framings share. */
const mixCam = (a: Cam, b: Cam, t: number): Cam => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const s = Math.exp(mix(Math.log(a.s), Math.log(b.s), t));
  const k = (s - a.s) / (b.s - a.s);
  return {s, ox: mix(a.ox, b.ox, k), oy: mix(a.oy, b.oy, k)};
};
const toScreen = (c: Cam, r: {x: number; y: number; w: number; h: number}, radius: number): Rect => ({
  x: c.ox + r.x * c.s,
  y: c.oy + r.y * c.s,
  w: r.w * c.s,
  h: r.h * c.s,
  r: radius,
});

// ── membership card ─────────────────────────────────────────────────
export const SHEET = centred(960, 540, 860, 936, 56);
export const SHEET_IN = {
  avatar: {cx: 960, cy: SHEET.y + 142, d: 176},
  name: {cx: 960, y: SHEET.y + 240, k: 2},
  sub: SHEET.y + 376,
  subSize: 40,
  perks: SHEET.y + 450,
  perkGap: 92,
  perkSize: 44,
  join: {x: SHEET.x + 60, y: SHEET.y + SHEET.h - 60 - 104, w: SHEET.w - 120, h: 104, r: 52} as Rect,
};

// ── end screen: YouTube puts a 620 × 349 video on each slot and its own
//    296 px Subscribe circle on the avatar ───────────────────────────
const FRAME = {w: 644, h: 373, r: 30};
export const END = {
  card: {x: 100, y: 152, w: 1046, h: 776, r: 30} as Rect,
  slots: [
    {x: 1176, y: 152, ...FRAME},
    {x: 1176, y: 555, ...FRAME},
  ] as Rect[],
  inset: 12,
  avatar: {cx: 623, cy: 388, d: 296},
  name: {cx: 623, y: 548, k: 2.35},
  pills: {y: 694, k: 3.15, gap: 8},
};
const PK = END.pills.k;
/** The end card spells out what you join. */
export const END_LABEL = 'Join membership';
const joinW = 16 + 30 + textWidth(END_LABEL, 14, 500) + 18;
const pillsW = (G.subscribe.w + END.pills.gap + joinW) * PK;
export const END_SUB: Rect = {x: END.avatar.cx - pillsW / 2, y: END.pills.y, w: G.subscribe.w * PK, h: 40 * PK, r: 20 * PK};
export const END_JOIN: Rect = {x: END_SUB.x + END_SUB.w + END.pills.gap * PK, y: END.pills.y, w: joinW * PK, h: 40 * PK, r: 20 * PK};

/** 0 at rest, 1 at the fastest point of a move; reaches exactly 0 just before the end so type lands razor sharp. */
const bank = (e: number) => Math.max(0, 4 * e * (1 - e) - 0.03) / 0.97;

export type Scene = ReturnType<typeof scene>;

export const scene = (t: number) => {
  const pull = at(t, TL.pull, TL.pullDur, EASE.pull);
  const push = at(t, TL.push, TL.pushDur);
  // big pieces share a move; small offsets between them keep it organic
  const toSheet = (delay = 0, dur = TL.sheetDur) => at(t, TL.sheet + delay, dur);
  const toEnd = (delay = 0, dur = TL.endDur) => at(t, TL.end + delay, dur);

  const camPage = mixCam(CAM_LOGO, CAM_PAGE, pull);
  const cam = mixCam(camPage, CAM_HEAD, push);
  const view = mixRect({x: 0, y: 0, w: PAGE.w, h: PAGE.h, r: 0}, {...VIEW, r: 0}, pull);
  // the card itself only closes in; it does not swell with the zoom
  const pageCard = mixRect(toScreen(camPage, view, mix(0, 26, pull)), toScreen(CAM_HEAD, HEAD, 48), push);
  const card = mixRect(mixRect(pageCard, SHEET, toSheet()), END.card, toEnd());

  const subbed = spring(t, TL.subClick + 0.08, 1.8, 0.86);
  const grow = subscribeWidth(clamp(subbed, 0, 1.06)) - G.subscribe.w;

  // avatar: leaves upwards first, then across, so it never crosses the name
  const av0 = {cx: cam.ox + AV.x * cam.s, cy: cam.oy + (AV.y - LIFT.avatar * push) * cam.s, d: 160 * cam.s};
  const avatar = {
    cx: mix(mix(av0.cx, SHEET_IN.avatar.cx, toSheet(0.14, 0.98)), END.avatar.cx, toEnd(0.02)),
    cy: mix(mix(av0.cy, SHEET_IN.avatar.cy, toSheet(0, 0.8)), END.avatar.cy, toEnd(0.02)),
    d: mix(mix(av0.d, SHEET_IN.avatar.d, toSheet(0, 0.8)), END.avatar.d, toEnd(0.02)),
  };

  const nm0 = {cx: cam.ox + (G.name.x + G.name.w / 2) * cam.s, y: cam.oy + G.name.y * cam.s, k: cam.s};
  const name = {
    cx: mix(mix(nm0.cx, SHEET_IN.name.cx, toSheet(0.06, 1.04)), END.name.cx, toEnd(0.05)),
    y: mix(mix(nm0.y, SHEET_IN.name.y, toSheet(0.02, 0.95)), END.name.y, toEnd(0.05)),
    k: mix(mix(nm0.k, SHEET_IN.name.k, toSheet(0.02, 0.95)), END.name.k, toEnd(0.05)),
  };

  const btnY = G.join.y - LIFT.buttons * push;
  const joinPage = toScreen(cam, {x: G.join.x + grow, y: btnY, w: G.join.w, h: 40}, 20 * cam.s);
  const join = mixRect(mixRect(joinPage, SHEET_IN.join, toSheet(0.02, 1.08)), END_JOIN, toEnd(0.06));

  // pointer
  const subC = {x: cam.ox + (G.subscribe.x + 74) * cam.s, y: cam.oy + (btnY + 28) * cam.s};
  const joinC = {x: joinPage.x + joinPage.w * PRESS.join.x, y: joinPage.y + joinPage.h * PRESS.join.y};
  const sheetC = {x: SHEET_IN.join.x + SHEET_IN.join.w * PRESS.confirm.x, y: SHEET_IN.join.y + SHEET_IN.join.h * PRESS.confirm.y};
  const arc = (a: Pt, b: Pt, k: number, bow: number): Pt => ({x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) + Math.sin(Math.PI * k) * bow});
  let p = arc({x: 1640, y: 1190}, subC, at(t, TL.push + 0.2, 0.95, EASE.glide), -50);
  p = arc(p, joinC, at(t, TL.joinHover - 0.33, 0.48, EASE.glide), 12);
  // the button slides away from under the pointer, which follows once the card has landed
  p = arc(p, sheetC, at(t, TL.sheet + 0.62, 0.8, EASE.glide), 14);
  p = arc(p, {x: 1500, y: 1240}, at(t, TL.confirm + 0.3, 0.85, EASE.in), 0);
  const press = (c: number) => pulse(t, c - 0.09, 0.09, 0.03, 0.24);

  // A drift you feel rather than see, so the calm moments never freeze; exactly 1 on the end screen.
  // It is part of the geometry: scaling the finished picture instead would make the text breathe in and out of focus.
  const drift = 1 + 0.014 * at(t, TL.pull + 1.0, TL.sheet - TL.pull - 0.9, EASE.soft) * (1 - toSheet()) + 0.012 * at(t, TL.sheet + 0.8, TL.end - TL.sheet - 0.7, EASE.soft) * (1 - toEnd());
  const mid = {x: card.x + card.w / 2, y: card.y + card.h / 2};
  const dx = (x: number) => mid.x + (x - mid.x) * drift;
  const dy = (y: number) => mid.y + (y - mid.y) * drift;
  const grown = (r: Rect): Rect => ({x: dx(r.x), y: dy(r.y), w: r.w * drift, h: r.h * drift, r: r.r * drift});

  return {
    t,
    pull,
    push,
    sheet: toSheet(),
    end: toEnd(),
    cam: {s: cam.s * drift, ox: dx(cam.ox), oy: dy(cam.oy)},
    card: grown(card),
    /** the card without the drift */
    rest: card,
    /** two more cards slide out from behind the main one, flush with its top and bottom edge */
    slots: END.slots.map((r, i) => grown({
      ...r,
      x: mix(SHEET.x + SHEET.w - FRAME.w - 36, r.x, toEnd(0.05 + i * 0.07, 1.15)),
      y: i === 0 ? card.y : card.y + card.h - FRAME.h,
    })),
    avatar: {cx: dx(avatar.cx), cy: dy(avatar.cy), d: avatar.d * drift},
    name: {cx: dx(name.cx), y: dy(name.y), k: name.k * drift},
    join: grown(join),
    joinPage: grown(joinPage),
    /** the white pill slides out from under the orange one, always at the same height as it */
    endSub: ((): Rect => {
      const k = join.h / 40;
      const w = G.subscribe.w * k;
      return grown({x: mix(join.x + join.w * 0.5 - w * 0.5, END_SUB.x, toEnd(0.16, 1.05)), y: join.y, w, h: join.h, r: join.h / 2});
    })(),
    endSubLabel: at(t, TL.end + 0.6, 0.35, EASE.soft),
    btnY,
    draw: {
      pen: PEN.total * at(t, TL.pen, TL.penDur, EASE.pen),
      lt: at(t, TL.glyph[0], TL.glyphDur, EASE.pen),
      slash: at(t, TL.glyph[1], TL.glyphDur, EASE.pen),
      gt: at(t, TL.glyph[2], TL.glyphDur, EASE.pen),
    },
    subbed,
    subFill: at(t, TL.subClick + 0.01, 0.45, EASE.pen),
    subSettle: at(t, TL.subClick + 0.56, 0.28, EASE.soft),
    bell: swing(t, TL.subClick + 0.32, 17, 3.1, 3.4),
    pointer: {
      x: dx(p.x),
      y: dy(p.y),
      press: Math.max(press(TL.subClick), press(TL.joinClick), press(TL.confirm)),
      opacity: at(t, TL.push + 0.15, 0.25, EASE.soft) * (1 - at(t, TL.confirm + 0.55, 0.3, EASE.soft)),
    },
    subPress: press(TL.subClick),
    joinPress: press(TL.joinClick),
    confirmPress: press(TL.confirm),
    subHover: at(t, TL.subHover, 0.2, EASE.soft) * (1 - at(t, TL.subClick, 0.2, EASE.soft)),
    joinHover: at(t, TL.joinHover, 0.18, EASE.soft),
    /** small text steps back once the pointer reaches the buttons */
    focus: at(t, TL.subHover - 0.25, 0.6, EASE.soft),
    /** white floods the Join pill from the pointer */
    joinFill: at(t, TL.joinClick + 0.01, 0.45, EASE.pen),
    confirmed: at(t, TL.confirm + 0.01, 0.45, EASE.pen),
    nudge: [pulse(t, TL.nudge, 0.28, 0.02, 0.55), pulse(t, TL.nudge + 0.32, 0.28, 0.02, 0.55)],
    /** the avatar's own disc, a shade darker than the page, shows once we see the page */
    disc: at(t, TL.pull + 0.25, 0.8, EASE.soft),
    /** the card banks into every move and lies flat again when it lands */
    tilt: {
      x: 5 * bank(pull) - 2.5 * bank(push) + 3 * bank(toSheet()) - 2.5 * bank(toEnd()),
      y: -8 * bank(pull) + 4 * bank(push) + 7 * bank(toSheet()) - 6 * bank(toEnd()),
    },
    /** height above the backdrop, for the shadow */
    lift: bank(push) * 0.6 + bank(toSheet()) + bank(toEnd()) + bank(pull),
    /** the backdrop moves a little less than the card, which gives depth */
    stage: 1.05 - 0.03 * pull + 0.03 * push - 0.03 * toSheet() + 0.02 * toEnd(),
    /** the lamp breathes slowly while the end screen holds */
    glow: 0.3 * Math.sin(Math.PI * clamp((t - TL.end - 1.2) / (SECONDS - TL.end - 1.2))) ** 2,
    drift,
    /** centre of the card: the pivot of the drift and the tilt */
    mid,
  };
};

/** Pen position on screen. */
export const penOnScreen = (t: number) => {
  const p = penAt(scene(t).draw.pen);
  return {x: LOGO_AT.x + ((p.x - 450) * LOGO_SIZE) / 900, y: LOGO_AT.y + ((p.y - 450) * LOGO_SIZE) / 900};
};

/** Everything that moves, as [coordinate, is it in the frame], for the motion-blur sampler. */
const track = (t: number) => {
  const s = scene(t);
  const out: [number, boolean][] = [];
  const point = (x: number, y: number) => {
    const seen = x > -20 && x < W + 20 && y > -20 && y < H + 20;
    out.push([x, seen], [y, seen]);
  };
  const edges = (r: Rect) => out.push([r.x, r.x > 0], [r.x + r.w, r.x + r.w < W], [r.y, r.y > 0], [r.y + r.h, r.y + r.h < H]);
  edges(s.card);
  [...s.slots, s.join, s.endSub].forEach(edges);
  edges({x: s.avatar.cx - s.avatar.d / 2, y: s.avatar.cy - s.avatar.d / 2, w: s.avatar.d, h: s.avatar.d, r: 0});
  edges({x: s.name.cx - (G.name.w * s.name.k) / 2, y: s.name.y, w: G.name.w * s.name.k, h: G.name.h * s.name.k, r: 0});
  point(s.pointer.x, s.pointer.y);
  // colour floods, perk rows and the strokes of the logo
  const always = (...v: number[]) => v.forEach((x) => out.push([x, true]));
  always(s.subFill * 163 * s.cam.s * 0.7, s.joinFill * s.join.w * 0.7, s.confirmed * s.join.w * 0.7);
  always(...TL.perks.map((p) => 40 * at(t, p, 0.8, EASE.out)));
  const u = (LOGO_SIZE / 900) * 0.7;
  always(s.draw.pen * u, s.draw.lt * 245 * u, s.draw.slash * 325 * u, s.draw.gt * 245 * u);
  for (let x = 0; x <= PAGE.w; x += 120) for (let y = 0; y <= 820; y += 82) point(s.cam.ox + x * s.cam.s, s.cam.oy + y * s.cam.s);
  return {s, out};
};

/** Fastest visible movement at time t, px per second. */
export const speedAt = (t: number) => {
  const h = 1 / 480;
  const a = track(Math.max(0, t - h));
  const b = track(t + h);
  const page = t >= TL.pull && t < TL.sheet + 0.5;
  const n = page ? a.out.length : a.out.length - 2 * 13 * 11;
  let m = 0;
  for (let i = 0; i < n; i++) if (a.out[i][1] || b.out[i][1]) m = Math.max(m, Math.abs(b.out[i][0] - a.out[i][0]));
  return (m / (2 * h)) * 1.42;
};
