const tone = (wave, from, to, duration, volume, delay = 0) => ({ wave, from, to, duration, volume, delay });
const hiss = (filter, from, to, duration, volume, delay = 0) => ({ wave: "noise", filter, from, to, duration, volume, delay });

/**
 * Every sound effect of contract C4, each a short stack of synthesised sweeps and noise bursts
 * (BR2.5): data, so they are listed, auditioned and tested without a browser.
 */
export const EFFECTS = Object.freeze({
  fire: [tone("pulse25", 1200, 500, 0.08, 0.22)],
  charge: [tone("pulse12", 220, 880, 0.45, 0.16), tone("triangle", 110, 440, 0.45, 0.2)],
  "charged-fire": [tone("pulse50", 1400, 200, 0.22, 0.25), hiss("highpass", 3000, 800, 0.15, 0.2)],
  "hit-enemy": [hiss("bandpass", 1800, 900, 0.06, 0.35), tone("pulse50", 400, 150, 0.06, 0.18)],
  "hit-angel": [tone("pulse25", 300, 80, 0.18, 0.28), hiss("lowpass", 900, 200, 0.18, 0.35)],
  hurt: [tone("sawtooth", 600, 120, 0.25, 0.22), tone("pulse25", 590, 118, 0.25, 0.12)],
  land: [hiss("lowpass", 400, 120, 0.05, 0.35), tone("triangle", 120, 60, 0.06, 0.35)],
  die: [tone("pulse50", 880, 55, 0.7, 0.22), hiss("lowpass", 2000, 100, 0.5, 0.3)],
  select: [tone("pulse12", 880, 880, 0.04, 0.18), tone("pulse12", 1320, 1320, 0.06, 0.18, 0.04)],
  "weapon-switch": [
    tone("pulse25", 660, 660, 0.05, 0.16), tone("pulse25", 990, 990, 0.05, 0.16, 0.05),
    tone("pulse25", 1320, 1320, 0.06, 0.16, 0.1),
  ],
  whirlwind: [hiss("bandpass", 400, 2400, 0.4, 0.35), tone("triangle", 200, 400, 0.4, 0.18)],
  "living-coal": [hiss("lowpass", 1200, 200, 0.35, 0.35), tone("pulse50", 180, 90, 0.3, 0.16)],
  "trumpet-call": [
    tone("sawtooth", 392, 392, 0.15, 0.2), tone("sawtooth", 523, 523, 0.15, 0.2, 0.15),
    tone("sawtooth", 659, 659, 0.3, 0.2, 0.3),
  ],
  "gate-open": [tone("triangle", 110, 440, 0.9, 0.3), tone("pulse12", 220, 880, 0.9, 0.1)],
  "power-received": [
    tone("pulse25", 523, 523, 0.07, 0.18), tone("pulse25", 659, 659, 0.07, 0.18, 0.07),
    tone("pulse25", 784, 784, 0.07, 0.18, 0.14), tone("pulse25", 1047, 1047, 0.2, 0.18, 0.21),
  ],
});

/** The C4 effect names, in the order the contract lists them. */
export const EFFECT_NAMES = Object.freeze(Object.keys(EFFECTS));
