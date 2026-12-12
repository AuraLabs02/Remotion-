"""
Soundtrack for the 15-second Cloud Codes end screen (src/endscreen/EndScreen.tsx).

    python3 scripts/generate_endscreen_audio.py   → public/audio/endscreen-mix.wav

Reuses the synth voices of generate_audio.py. 120 BPM with the first downbeat on
frame 36, the moment the logo finishes drawing; the subscribe click (frame 126)
and the JOIN click (frame 186) also land on beats.
"""

import importlib.util
import os

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('reel_audio', os.path.join(HERE, 'generate_audio.py'))
ga = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ga)

SR = ga.SR
FPS = 30
DUR = 15.0
DOWNBEAT = 36 / FPS  # 1.2 s
BEAT = 0.5

CHORDS = {
    **ga.CHORD,
    'C': {'bass': 36, 'notes': [60, 64, 67, 71, 74]},
}
# one chord per bar (4 beats = 2 s) from the downbeat
PROGRESSION = ['F', 'G', 'Em', 'Am', 'F', 'G']


def at(beat):
    return DOWNBEAT + beat * BEAT


def music():
    N = int((DUR + 2) * SR)
    drums, bass, pads, arps = (np.zeros((N, 2)) for _ in range(4))
    K = ga.lp(ga.kick(f0=150, drive=1.8), 2500)
    HC = ga.hat()
    C = ga.clap()

    # intro: a filtered pad swelling into the first downbeat
    pre = sum(ga.supersaw(ga.midi(n), DOWNBEAT + 0.1) for n in [57, 60, 64])
    curve = np.linspace(0, 1, len(pre)) ** 2
    pre = np.stack([ga.sweep_filter(pre[:, c], [300, 700, 1500, 3000], curve) for c in range(2)], axis=1)
    pre *= (np.linspace(0, 1, len(pre)) ** 2 * 0.12)[:, None]
    ga.place(pads, pre, 0)

    bars = len(PROGRESSION)
    for b in range(bars * 4):
        ga.place(drums, ga.stereo(K * 0.75), at(b))
        ga.place(drums, ga.stereo(HC * 0.12, 0.3), at(b + 0.5))
        if b >= 8:
            ga.place(drums, ga.stereo(HC * 0.06, -0.3), at(b + 0.25))
            ga.place(drums, ga.stereo(HC * 0.06, -0.3), at(b + 0.75))
        if b >= 4 and b % 2 == 1:
            ga.place(drums, ga.stereo(C * 0.3, 0, 0.004), at(b))

    for i, name in enumerate(PROGRESSION):
        ch = CHORDS[name]
        start = at(i * 4)
        note = ga.bass_note(ga.midi(ch['bass']), 4 * BEAT, 'sustain')
        note *= ga.sidechain(len(note), 0, 0.6, 8)
        ga.place(bass, ga.stereo(note * 0.7), start)
        p = sum(ga.supersaw(ga.midi(n), 4 * BEAT + 0.15) for n in ch['notes'])
        p = np.stack([ga.lp(p[:, c], 2600) for c in range(2)], axis=1)
        p *= ga.adsr(len(p), 0.05, 0.4, 0.85, 0.2, 4 * BEAT - 0.05)[:, None]
        p *= ga.sidechain(len(p), 0, 0.45, 8)[:, None]
        ga.place(pads, p * 0.15, start)
        if i >= 1:  # 8th-note pluck arpeggio
            pattern = [0, 1, 2, 3, 2, 1, 2, 3]
            for k in range(8):
                n = ch['notes'][pattern[k]] + 12
                ga.place(arps, ga.stereo(ga.pluck(ga.midi(n), 0.32, bright=4800) * (0.1 if k % 2 == 0 else 0.07),
                                         0.3 if k % 2 else -0.3), start + k * BEAT / 2)

    # ending: resolve on Cmaj9 with a soft hit and a bell sparkle
    end = at(bars * 4)
    fin = sum(ga.supersaw(ga.midi(n), DUR - end + 0.5, voices=9, detune=0.2) for n in CHORDS['C']['notes'])
    fin = np.stack([ga.lp(fin[:, c], 2800) for c in range(2)], axis=1)
    fin *= ga.adsr(len(fin), 0.02, 0.8, 0.6, 0.9, DUR - end - 0.9)[:, None]
    ga.place(pads, fin * 0.18, end)
    sub = ga.bass_note(ga.midi(36), DUR - end, 'sustain') * np.exp(-ga.T(DUR - end) * 1.2)
    ga.place(bass, ga.stereo(sub * 0.7), end)
    ga.place(drums, ga.stereo(K * 0.8), end)
    for i, n in enumerate([72, 76, 79, 83, 86]):
        ga.place(arps, ga.stereo(ga.pluck(ga.midi(n), 0.9, bright=8000, k=8) * 0.09, (i - 2) * 0.3), end + i * 0.08)

    arps = ga.reverb(arps, 1.4, 0.3)
    pads = ga.reverb(pads, 2.2, 0.22)
    drums = ga.reverb(drums, 0.9, 0.1)
    mix = drums * 0.8 + bass * 0.75 + pads * 1.6 + arps * 1.5
    return np.tanh(mix * 1.1) / np.tanh(1.1)


def sfx_bank():
    return {
        'whoosh': ga.sfx_whoosh(0.6),
        'whoosh_fast': ga.sfx_whoosh(0.32, 500, 7000, 0.6),
        'swoosh_up': ga.sfx_swoosh_up(),
        'reverse_swell': ga.sfx_reverse_swell(0.9),
        'impact_soft': ga.sfx_impact(1.6, False),
        'shimmer': ga.sfx_shimmer(1.3),
        'blip': ga.sfx_blip(),
        'blip_hi': ga.sfx_blip(91, 0.14),
        'tick': ga.sfx_tick(),
        'hover': ga.sfx_hover(),
        'pop': ga.sfx_pop(),
        'pop_soft': ga.lp(ga.sfx_pop(260, 700, 0.2), 3000),
        'click': ga.sfx_click(),
        'bell': ga.sfx_bell_ding(),
        'success': ga.sfx_success(),
    }


# (frame, sfx, gain)
CUES = [
    (9, 'reverse_swell', 0.32),
    (3, 'whoosh', 0.22),
    (15, 'swoosh_up', 0.18),
    (25, 'blip', 0.14),
    (30, 'blip_hi', 0.12),
    (36, 'impact_soft', 0.55),
    (37, 'shimmer', 0.28),
    (50, 'whoosh', 0.3),
    (62, 'tick', 0.14),
    (68, 'tick', 0.14),
    (74, 'tick', 0.14),
    (82, 'pop_soft', 0.32),
    (92, 'whoosh_fast', 0.22),
    (106, 'pop', 0.24),
    (118, 'hover', 0.22),
    (126, 'click', 0.5),
    (128, 'pop_soft', 0.32),
    (134, 'bell', 0.32),
    (178, 'hover', 0.22),
    (186, 'click', 0.5),
    (187, 'success', 0.42),
    (190, 'blip', 0.14),
    (198, 'blip', 0.14),
    (206, 'blip_hi', 0.14),
    (250, 'bell', 0.1),
    (340, 'bell', 0.1),
]


def main():
    bank = {}
    for name, x in sfx_bank().items():
        x = ga.fade(np.stack([x, x], axis=1) if x.ndim == 1 else x)
        bank[name] = ga.norm(x, 0.89)
    mix = music() * 0.72
    for frame, name, gain in CUES:
        ga.place(mix, bank[name] * gain, frame / FPS)
    mix = mix[: int(DUR * SR)]
    tail = int(0.6 * SR)
    mix[-tail:] *= np.linspace(1, 0, tail)[:, None] ** 1.5
    out, g = ga.limiter(mix)
    print(f'end screen: max gain reduction {20 * np.log10(g.min()):.1f} dB')
    ga.write('endscreen-mix.wav', out, normalize=False)
    print('wrote public/audio/endscreen-mix.wav')


if __name__ == '__main__':
    main()
