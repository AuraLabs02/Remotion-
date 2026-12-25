// Renders the end screen with true motion blur.
//
//   node scripts/render-endscreen.mjs                      full quality 1080p60 master
//   node scripts/render-endscreen.mjs --draft              quick look (30 fps, light blur)
//   node scripts/render-endscreen.mjs --fast               full motion blur, quicker capture
//   node scripts/render-endscreen.mjs --from=4 --to=6      only part of the film
//   node scripts/render-endscreen.mjs --encode-only        re-encode / re-mux the sound
//
// Every finished frame is the average of several moments inside a 180° shutter,
// the way After Effects does it. Fast frames get more samples than still ones.
import {bundle} from '@remotion/bundler';
import {renderFrames, selectComposition} from '@remotion/renderer';
import {execFileSync, spawn} from 'node:child_process';
import {existsSync, mkdirSync, readdirSync, rmSync} from 'node:fs';
import path from 'node:path';

const arg = (k, d) => {
  const hit = process.argv.find((a) => a === `--${k}` || a.startsWith(`--${k}=`));
  return hit === undefined ? d : hit.includes('=') ? hit.split('=')[1] : true;
};
const draft = Boolean(arg('draft', false));
const fast = draft || Boolean(arg('fast', false));
const fps = Number(arg('fps', draft ? 30 : 60));
const quality = Number(arg('quality', draft ? 0.25 : 1));
const scale = Number(arg('scale', 1));
const shutter = Number(arg('shutter', 180)) / 360;
const dir = path.resolve(arg('frames', `out/.frames/${draft ? 'draft' : 'final'}-${fps}`));
const outFile = path.resolve(arg('out', draft ? 'out/draft.mp4' : 'out/cloud-codes-end-screen.mp4'));
const audio = path.resolve(arg('audio', 'public/audio/endscreen-mix.wav'));
const concurrency = Number(arg('concurrency', 4));
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE ?? null;
// one renderer process per tab, so all CPU cores are used
const chromiumOptions = {enableMultiProcessOnLinux: true};
mkdirSync(dir, {recursive: true});

const serveUrl = arg('encode-only', false) ? null : await bundle({entryPoint: path.resolve('src/index.ts')});
if (serveUrl) {
  const probe = await selectComposition({serveUrl, id: 'EndScreenSamples', browserExecutable, chromiumOptions, inputProps: {plan: null, fps}});
  const {seconds, speed} = probe.props;
  const total = Math.round(seconds * fps);
  const first = Math.max(0, Math.round(Number(arg('from', 0)) * fps));
  const last = Math.min(total, Math.round(Number(arg('to', seconds)) * fps));
  if (arg('clean', false)) rmSync(dir, {recursive: true, force: true}), mkdirSync(dir, {recursive: true});

  // speed[] is the fastest on-screen movement in px per second, sampled at 240 Hz
  const plan = [];
  const count = {};
  for (let f = first; f < last; f++) {
    const t = f / fps;
    const px = speed[Math.min(speed.length - 1, Math.round(t * 240))] * (shutter / fps);
    // one sample every ~1.6 px of travel keeps edges continuous
    const n = Math.max(1, Math.min(48, Math.ceil((px / 1.6) * quality)));
    count[f] = n;
    for (let i = 0; i < n; i++) plan.push([f, t + ((i + 0.5) / n - 0.5) * (shutter / fps)]);
  }
  console.log(`${last - first} frames, ${plan.length} samples (${(plan.length / (last - first)).toFixed(1)} per frame)`);

  const workers = Array.from({length: Math.max(1, Math.round(concurrency / 2))}, () => {
    const p = spawn('python3', ['scripts/blend_frames.py', dir], {stdio: ['pipe', 'inherit', 'inherit']});
    p.done = new Promise((ok, no) => p.on('close', (c) => (c === 0 ? ok() : no(new Error(`blend worker exited with ${c}`)))));
    return p;
  });
  const composition = await selectComposition({serveUrl, id: 'EndScreenSamples', browserExecutable, chromiumOptions, inputProps: {plan: plan.map((p) => Math.max(0, Number(p[1].toFixed(6)))), fps}});
  const t0 = Date.now();
  let done = 0;
  await renderFrames({
    composition,
    serveUrl,
    inputProps: composition.props,
    browserExecutable,
    chromiumOptions,
    // twice as fast, for a little colour detail at hard edges
    imageFormat: fast ? 'jpeg' : 'png',
    jpegQuality: fast ? 100 : undefined,
    scale,
    concurrency,
    outputDir: null,
    muted: true,
    onStart: () => undefined,
    onFrameUpdate: () => undefined,
    onFrameBuffer: async (buffer, i) => {
      const f = plan[i][0];
      const head = Buffer.alloc(12);
      head.writeUInt32LE(f, 0);
      head.writeUInt32LE(count[f], 4);
      head.writeUInt32LE(buffer.length, 8);
      const w = workers[f % workers.length].stdin;
      w.write(head);
      if (!w.write(buffer)) await new Promise((r) => w.once('drain', r));
      if (++done % 500 === 0) console.log(`${done}/${plan.length}  ${(done / ((Date.now() - t0) / 1000)).toFixed(0)} samples/s`);
    },
  });
  for (const w of workers) w.stdin.end();
  await Promise.all(workers.map((w) => w.done));
  console.log(`rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

if (arg('no-encode', false)) process.exit(0);
const frames = readdirSync(dir).filter((f) => /^f\d{5}\.png$/.test(f)).sort();
const start = Number(frames[0].slice(1, 6));
const ff = (args) => execFileSync('npx', ['remotion', 'ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', ...args], {stdio: 'inherit'});
ff([
  '-framerate', String(fps), '-start_number', String(start), '-i', path.join(dir, 'f%05d.png'),
  ...(existsSync(audio) ? ['-ss', String(start / fps), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '320k'] : []),
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int+lanczos,format=yuv420p',
  '-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'slow', '-crf', String(arg('crf', draft ? 20 : 14)), '-profile:v', 'high',
  // spend more bits on the long smooth gradients so they stay clean after YouTube re-compresses them
  ...(draft ? [] : ['-x264-params', 'aq-mode=3:aq-strength=1.1:deblock=-1,-1']),
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-t', String(frames.length / fps), '-movflags', '+faststart', outFile,
]);
console.log('wrote', path.relative(process.cwd(), outFile));
