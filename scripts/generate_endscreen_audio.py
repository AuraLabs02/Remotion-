"""
Soundtrack for the 15-second Cloud Codes end screen (src/endscreen/EndScreen.tsx).

    python3 scripts/generate_endscreen_audio.py   → public/audio/endscreen-mix.wav

Reuses the synth voices of generate_audio.py. 120 BPM with the first downbeat on
frame 26, the moment the logo finishes drawing; the Subscribe, bell, Join and
landing hits fall on the same beat grid.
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
DOWNBEAT = 26 / FPS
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
        'whoosh_big': ga.sfx_whoosh_big(1.1),
        'swoosh_up': ga.sfx_swoosh_up(),
        'reverse_swell': ga.sfx_reverse_swell(0.9),
        'impact_soft': ga.sfx_impact(1.6, False),
        'shimmer': ga.sfx_shimmer(1.3),
        'glint': ga.sfx_glint(),
        'blip': ga.sfx_blip(),
        'blip_hi': ga.sfx_blip(91, 0.14),
        'tick': ga.sfx_tick(),
        'hover': ga.sfx_hover(),
        'pop': ga.sfx_pop(),
        'pop_soft': ga.lp(ga.sfx_pop(260, 700, 0.2), 3000),
        'click': ga.sfx_click(),
        'bell': ga.sfx_bell_ding(),
        'success': ga.sfx_success(),
        'confetti': ga.sfx_confetti(),
        'processing': ga.sfx_processing(0.5),
    }


# (frame, sfx, gain) — matches src/endscreen/EndScreen.tsx
CUES = [
    (0, 'reverse_swell', 0.22),
    (2, 'whoosh', 0.2),
    (16, 'blip', 0.12),
    (21, 'blip_hi', 0.1),
    (26, 'impact_soft', 0.5),
    (27, 'shimmer', 0.24),
    (24, 'whoosh_big', 0.3),
    (46, 'pop_soft', 0.2),
    (50, 'tick', 0.1),
    (54, 'tick', 0.1),
    (58, 'tick', 0.1),
    (52, 'whoosh', 0.22),
    (62, 'tick', 0.16),
    (80, 'hover', 0.2),
    (86, 'click', 0.5),
    (88, 'pop_soft', 0.3),
    (101, 'click', 0.4),
    (102, 'swoosh_up', 0.22),
    (110, 'hover', 0.15),
    (116, 'click', 0.45),
    (118, 'bell', 0.32),
    (128, 'whoosh', 0.24),
    (134, 'tick', 0.16),
    (150, 'hover', 0.2),
    (161, 'click', 0.5),
    (162, 'swoosh_up', 0.4),
    (172, 'pop_soft', 0.22),
    (176, 'tick', 0.14),
    (180, 'tick', 0.1),
    (186, 'tick', 0.1),
    (200, 'hover', 0.2),
    (206, 'click', 0.5),
    (208, 'processing', 0.14),
    (221, 'success', 0.5),
    (222, 'confetti', 0.45),
    (223, 'pop', 0.3),
    (238, 'whoosh', 0.3),
    (246, 'whoosh_fast', 0.25),
    (262, 'whoosh_big', 0.42),
    (270, 'tick', 0.1),
    (275, 'tick', 0.1),
    (280, 'tick', 0.1),
    (285, 'tick', 0.1),
    (292, 'pop', 0.12),
    (296, 'impact_soft', 0.42),
    (297, 'shimmer', 0.24),
    (300, 'pop', 0.12),
    (336, 'glint', 0.14),
    (396, 'glint', 0.14),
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
