// Writes the beats and real movement curves of the end screen for the sound design.
import {build} from 'esbuild';
import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const tmp = path.resolve('node_modules/.cache/endscreen-scene.mjs');
await build({entryPoints: ['src/endscreen/scene.ts'], bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', external: ['react', 'react/jsx-runtime', 'remotion', '@remotion/paths'], outfile: tmp, logLevel: 'error'});
const {penOnScreen, scene, SECONDS, TL} = await import(pathToFileURL(tmp));
rmSync(tmp);

const rate = 240;
const n = SECONDS * rate + 1;
const S = Array.from({length: n}, (_, i) => scene(i / rate));
const d = (f) => S.map((_, i) => (f(S[Math.min(n - 1, i + 1)]) - f(S[Math.max(0, i - 1)])) * (rate / 2));
const mag = (...fs) => {
  const ds = fs.map(d);
  return S.map((_, i) => Math.hypot(...ds.map((a) => a[i])));
};
// share of the frame that is not covered by the main card: how fast the orange set opens up
const span = (a, b, hi) => Math.max(0, Math.min(hi, b) - Math.max(0, a));
const open = (s) => 1 - (span(s.card.x, s.card.x + s.card.w, 1920) * span(s.card.y, s.card.y + s.card.h, 1080)) / (1920 * 1080);
const r = (a, k = 1) => a.map((v) => Math.round(v * k) / k);
const out = {
  rate,
  seconds: SECONDS,
  TL,
  // zoom of the page in octaves per second, and card / slot movement in px per second
  zoom: r(d((s) => Math.log2(s.cam.s)), 1000),
  open: r(d(open), 1000),
  card: r(mag((s) => s.card.x, (s) => s.card.y, (s) => s.card.x + s.card.w, (s) => s.card.y + s.card.h).map((v) => Math.min(v, 9000))),
  slotA: r(mag((s) => s.slots[0].x, (s) => s.slots[0].y)),
  slotB: r(mag((s) => s.slots[1].x, (s) => s.slots[1].y)),
  pointer: r(mag((s) => s.pointer.x, (s) => s.pointer.y).map((v, i) => (S[i].pointer.opacity > 0.05 ? v : 0))),
  pen: r(d((s) => s.draw.pen)),
  penX: r(S.map((s) => penOnScreen(s.t).x)),
  x: {sub: r(S.map((s) => s.pointer.x))[Math.round(TL.subClick * rate)], join: r(S.map((s) => s.pointer.x))[Math.round(TL.joinClick * rate)], confirm: r(S.map((s) => s.pointer.x))[Math.round(TL.confirm * rate)]},
};
mkdirSync('out/.cache', {recursive: true});
writeFileSync('out/.cache/endscreen-cues.json', JSON.stringify(out));
const peak = (a, from, to) => {
  let b = Math.round(from * rate);
  for (let i = b; i < to * rate; i++) if (a[i] > a[b]) b = i;
  return (b / rate).toFixed(3);
};
console.log('card peaks: pull', peak(out.zoom.map(Math.abs), TL.pull, TL.push), '(orange opens', peak(out.open, TL.pull, TL.push) + ')', '| push', peak(out.zoom, TL.push, TL.subClick), '| sheet', peak(out.card, TL.sheet, TL.confirm), '| end', peak(out.card, TL.end, TL.end + 2), '| slots', peak(out.slotA, TL.end, TL.end + 2), peak(out.slotB, TL.end, TL.end + 2), '| x', JSON.stringify(out.x));
