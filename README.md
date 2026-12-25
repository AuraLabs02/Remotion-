# Cloud Codes · YouTube Membership — Motion Graphics Reel

A 40-second UI motion showreel of a viewer joining the **[Cloud Codes](https://youtube.com/@Cloud-Codes)** channel membership, built entirely in code with [Remotion](https://remotion.dev).

[![Cloud Codes membership reel: click to watch](out/preview/poster.jpg)](out/cloud-codes-membership-reel.mp4)

- **Output:** 1920×1080 · 30 fps · H.264 + AAC stereo, at [`out/cloud-codes-membership-reel.mp4`](out/cloud-codes-membership-reel.mp4)
- **UI:** a faithful recreation of YouTube's desktop dark theme: masthead, guide, channel page, the Join dialog with levels, checkout, the welcome dialog, live chat with member badges, and the members-only shelf.
- **Motion:** a CSS-3D virtual camera with velocity-based motion blur, exploded 3D UI layers, shared-element morphs (the Join button grows into the dialog, and the Buy button morphs into a spinner and then a check mark), kinetic typography, confetti physics, light sweeps, rays and film grain.
- **Sound:** an original 120 BPM track and 26 sound effects, all synthesised from scratch in Python (no samples). Every cut, click and hit lands on the beat.

## End screen (15 s)

One idea: a single dark card on an orange studio backdrop that never leaves the screen. It only changes shape, so there are no cuts.

| Time | What happens |
| --- | --- |
| 0:00 | A line sweeps in from the left and draws the Cloud Codes logo |
| 0:01.3 | The camera pulls back: the logo was the avatar on the real channel page |
| 0:03.3 | The card tightens to the channel header, and **Subscribe** is pressed |
| 0:05.4 | **Join** is pressed, and the card reshapes into the membership card with its perks |
| 0:08.7 | The card splits into three: the channel card and two video slots |
| 0:10 | Everything holds still for YouTube's clickable elements |

[![Cloud Codes end screen](out/preview/end-screen.jpg)](out/cloud-codes-end-screen.mp4)

1920×1080, 60 fps, sound effects only (no music).

**Placing YouTube's end-screen elements.** In YouTube Studio → Editor → End screen, start the elements **5 seconds before the end** (0:10 of this clip). They cover the logo and the two dimmed thumbnails exactly:

![Where YouTube's elements go: Subscribe on the logo, two videos on the slots](out/preview/end-screen-placement.jpg)

| Element | Drop it on | Left edge | Top edge | Size at 1080p |
| --- | --- | --- | --- | --- |
| Subscribe | the logo | 475 px (24.7 %) | 240 px (22.2 %) | 296 px circle |
| Video | the upper slot | 1188 px (61.9 %) | 164 px (15.2 %) | 620 × 349 px |
| Video | the lower slot | 1188 px (61.9 %) | 567 px (52.5 %) | 620 × 349 px |

**Rendering**

```bash
pip install numpy scipy pillow opencv-python-headless
npm run audio:endscreen      # sound design → public/audio/endscreen-mix.wav
npm run render:endscreen     # full quality → out/cloud-codes-end-screen.mp4 (several minutes)
npm run draft:endscreen      # quick look   → out/draft.mp4
```

- **Motion blur** is real, not a filter: each frame is the average of up to 48 moments inside a 180° shutter, blended in linear light ([`scripts/render-endscreen.mjs`](scripts/render-endscreen.mjs)).
- **Timing and layout** live in one place, [`src/endscreen/scene.ts`](src/endscreen/scene.ts). The picture, the motion blur and the sound all read from it, so changing a beat there moves everything together.
- **The interface** is measured from the live channel page (December 2026). Its text is drawn as outlines so it glides instead of shimmering. After changing characters or fonts, run `python3 scripts/make_glyphs.py` (needs `pip install fonttools brotli uharfbuzz`). The orange backdrop is painted by `scripts/make_stage.py`.
- **Perks** on the membership card are in [`src/endscreen/perks.ts`](src/endscreen/perks.ts). No price is shown. Counts, thumbnails and the “Popular videos” shelf come from `npm run fetch-brand`.
- **Sound effects** in `public/sfx/` are from the [SFX Kit by Wyzowl](https://wyzowl.com/sfx-kit/) (CC0, no credit required). The moving air is generated from the film's own speed curves by [`scripts/generate_endscreen_audio.py`](scripts/generate_endscreen_audio.py).

## Storyboard

![Storyboard](out/preview/storyboard.jpg)

| Time | Chapter | What happens |
| --- | --- | --- |
| 0:00 | Hook | "ONE CLICK." → a click shatters the words → "BECOME A MEMBER" slams in → the camera dives into the play button |
| 0:04 | 01 Discover | A red iris opens onto the channel page (skeleton load → content). Subscribe → Subscribed plus a toast. The camera pushes in to **Join** |
| 0:08 | 02 Choose a level | The Join button grows into the membership dialog. An exploded 3D orbit shows the levels. Perks light up, then **Cloud Pro** is picked |
| 0:14 | 03 Checkout | A whip-pan to checkout. A 3D card flies into the payment slot. Buy → spinner → ✓. "Unlocking membership" builds up |
| 0:22 | 04 Welcome | The drop: the loyalty badge flips in, confetti cannons fire, perks orbit, then the badge lands in YouTube's welcome dialog |
| 0:28 | 05 Member perks | Green member name and badge in live chat, members-only videos unlock, the loyalty badge levels up |
| 0:34 | Outro | The whole flow at a glance → end card with a Join button that turns into "Cloud Pro member" |

## Run it

```bash
npm install
npm run studio   # interactive preview in the browser
npm run render   # → out/cloud-codes-membership-reel.mp4
```

Remotion downloads its own headless Chrome on first render. To use an existing Chrome or Chromium instead, set `REMOTION_BROWSER_EXECUTABLE=/path/to/chrome`.

## Use the channel's real branding

The reel ships with vector stand-ins for the logo, banner and thumbnails. There are two ways to swap in the real ones. Either way, the whole reel re-themes from the logo's colours: glows, gradients, badges, the payment card and the backgrounds.

**Option A: fetch everything automatically.** This needs access to `youtube.com`, `yt3.googleusercontent.com`, `yt3.ggpht.com` and `i.ytimg.com`.

```bash
pip install pillow
npm run fetch-brand      # logo, banner, latest thumbnails, titles, views, durations, subscriber count, colours
npm run render
```

**Option B: drop the files in yourself**, then extract the colours from the logo:

| File | Used for |
| --- | --- |
| `public/brand/avatar.png` (or `.jpg`/`.webp`) | Channel logo, used everywhere the avatar appears |
| `public/brand/banner.jpg` | Channel banner on the channel page |
| `public/brand/thumb-1.jpg` … `thumb-8.jpg` | Video grid thumbnails, in the order of `VIDEOS` |
| `public/brand/members-1.jpg` … `members-3.jpg` | Members-only shelf thumbnails |

```bash
npm run brand-colors     # writes the palette to src/config/live.json
npm run render
```

Fetched data lands in [`src/config/live.json`](src/config/live.json) and overrides the defaults in [`src/config/channel.ts`](src/config/channel.ts). Anything else, including membership levels, prices, perks and chat messages, is edited in `channel.ts`.

## Regenerate the audio

```bash
pip install numpy scipy
npm run audio
```

This rebuilds the music stem and all 26 sound effects, then mixes them into `public/audio/mix.wav`, the master the video plays. The master sits at about -13 LUFS with a -1 dBFS peak ceiling. The stems (`music.wav`, `sfx/*.wav`) are written next to it and are git-ignored.

Sound-effect timing lives in [`src/audio/cues.ts`](src/audio/cues.ts). The music follows the same beat grid as the picture ([`src/config/timing.ts`](src/config/timing.ts), 120 BPM, one beat = 15 frames).

## Project layout

```
src/
  endscreen/           the 15 s end screen (scene.ts = timing and layout, Film.tsx = picture, yt/ = YouTube interface)
  Reel.tsx             main composition (scenes + HUD + grain + soundtrack)
  config/              timing (beat grid) and channel data
  lib/                 3D camera, easing and spring helpers
  ui/                  YouTube dark-theme UI kit (pure, prop-driven components)
  fx/                  backdrop, particles, kinetic type, HUD
  scenes/              Hook · BrowserAct · Drop · Perks · Outro
  audio/               soundtrack + SFX cue sheet
scripts/
  render-endscreen.mjs motion-blur renderer for the end screen (blend_frames.py averages the samples)
  generate_audio.py    procedural music + SFX synthesiser and master mix
  export-cues.mjs      exports the cue sheet for the mixer
  stills.mjs           batch still renderer for frame review
  contact.py           tiles review stills into a contact sheet
public/                fonts (Roboto, Inter, JetBrains Mono), audio, optional brand art
```

---

YouTube, its logo and UI are trademarks of Google LLC. They are recreated here only to demo a membership flow for the Cloud Codes channel, in a motion-design portfolio piece.
