// Time-based motion helpers (seconds, not frames) so the film can be sampled at
// any moment. That is what makes true motion blur possible.

export type Ease = (t: number) => number;

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** CSS-style cubic bezier, solved precisely. */
export const bezier = (x1: number, y1: number, x2: number, y2: number): Ease => {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const X = (u: number) => ((ax * u + bx) * u + cx) * u;
  const Y = (u: number) => ((ay * u + by) * u + cy) * u;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let u = t;
    for (let i = 0; i < 40; i++) {
      const e = X(u) - t;
      if (Math.abs(e) < 1e-9) break;
      if (e > 0) hi = u;
      else lo = u;
      const d = (3 * ax * u + 2 * bx) * u + cx;
      const n = u - e / d;
      u = d > 1e-7 && n > lo && n < hi ? n : (lo + hi) / 2;
    }
    return Y(u);
  };
};

export const EASE = {
  /** Camera and big shapes: gathers gently, then a long calm landing. */
  move: bezier(0.5, 0, 0.2, 1),
  /** The big pull-back: the calmest curve of all, because it covers the most ground. */
  pull: bezier(0.42, 0, 0.26, 1),
  /** Softer, more even in-out for slow travel. */
  glide: bezier(0.45, 0, 0.22, 1),
  /** The pen: arrives fast, slows into the curve. */
  pen: bezier(0.3, 0.15, 0.25, 1),
  /** Things arriving. */
  out: bezier(0.16, 1, 0.3, 1),
  /** Things leaving. */
  in: bezier(0.6, 0, 0.9, 0.4),
  /** Fades. */
  soft: bezier(0.4, 0, 0.4, 1),
};

/** Eased 0→1 progress of a move that starts at `start` and lasts `dur` seconds. */
export const at = (t: number, start: number, dur: number, ease: Ease = EASE.move) => ease(clamp((t - start) / dur));

/** Same, but there and back: 0→1→0 with a hold. */
export const pulse = (t: number, start: number, up: number, hold: number, down: number, ease: Ease = EASE.soft) =>
  at(t, start, up, ease) * (1 - at(t, start + up + hold, down, ease));

/** Spring response 0→1. `freq` in Hz, `damping` 1 = no overshoot. */
export const spring = (t: number, start: number, freq = 2.2, damping = 0.82) => {
  const s = t - start;
  if (s <= 0) return 0;
  const w = 2 * Math.PI * freq;
  if (damping >= 1) return 1 - Math.exp(-w * s) * (1 + w * s);
  const wd = w * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * w * s) * (Math.cos(wd * s) + ((damping * w) / wd) * Math.sin(wd * s));
};

/** Decaying swing (bell, small impacts). */
export const swing = (t: number, start: number, amp: number, freq: number, decay: number) => {
  const s = t - start;
  return s <= 0 ? 0 : amp * Math.sin(2 * Math.PI * freq * s) * Math.exp(-decay * s) * Math.min(1, s * 18);
};

export type Rect = {x: number; y: number; w: number; h: number; r: number};
export const mixRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  w: mix(a.w, b.w, t),
  h: mix(a.h, b.h, t),
  r: mix(a.r, b.r, t),
});
/** Rectangle from its centre, handy for shapes that grow in place. */
export const centred = (cx: number, cy: number, w: number, h: number, r: number): Rect => ({x: cx - w / 2, y: cy - h / 2, w, h, r});
