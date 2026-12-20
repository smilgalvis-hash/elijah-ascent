const HARMONICS = 64;
const PULSE_DUTIES = { pulse12: 0.125, pulse25: 0.25, pulse50: 0.5 };
const NATIVE_WAVES = { triangle: "triangle", sawtooth: "sawtooth" };
const ATTACK = 0.005;
const DECAY = 0.06;
const SUSTAIN = 0.55;
const RELEASE = 0.012;
const VIBRATO_DELAY = 0.12;
const VIBRATO_RATE = 5.5;
const VIBRATO_CENTS = 14;

/** Loudness of each chip wave at full note velocity, so the pulses do not drown the triangle bass. */
export const WAVE_VOLUME = { pulse12: 0.16, pulse25: 0.18, pulse50: 0.15, triangle: 0.4, sawtooth: 0.11, noise: 0.3 };

const perContext = new WeakMap();

const resourcesFor = (context) => {
  if (!perContext.has(context)) perContext.set(context, { waves: new Map(), noise: null });
  return perContext.get(context);
};

/** The band-limited pulse of a duty cycle, as Fourier coefficients. */
function pulseWave(context, duty) {
  const real = new Float32Array(HARMONICS);
  const imag = new Float32Array(HARMONICS);
  for (let harmonic = 1; harmonic < HARMONICS; harmonic += 1) {
    real[harmonic] = (2 / (harmonic * Math.PI)) * Math.sin(harmonic * Math.PI * duty);
  }
  return context.createPeriodicWave(real, imag);
}

/** One second of white noise, looped by every noise voice. */
function noiseBuffer(context) {
  const resources = resourcesFor(context);
  if (!resources.noise) {
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
    resources.noise = buffer;
  }
  return resources.noise;
}

function oscillator(context, wave) {
  const node = context.createOscillator();
  if (NATIVE_WAVES[wave]) {
    node.type = NATIVE_WAVES[wave];
  } else {
    const resources = resourcesFor(context);
    if (!resources.waves.has(wave)) resources.waves.set(wave, pulseWave(context, PULSE_DUTIES[wave] ?? 0.5));
    node.setPeriodicWave(resources.waves.get(wave));
  }
  return node;
}

function noise(context) {
  const node = context.createBufferSource();
  node.buffer = noiseBuffer(context);
  node.loop = true;
  return node;
}

/** A gain that rises in `ATTACK`, decays to a sustain level and releases at `end`. */
function envelope(context, peak, time, end) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(peak, time + ATTACK);
  gain.gain.setTargetAtTime(peak * SUSTAIN, time + ATTACK, DECAY / 3);
  gain.gain.setTargetAtTime(0, Math.max(time + ATTACK, end - RELEASE), RELEASE / 3);
  return gain;
}

/** A gain that strikes at `peak` and dies away over `length`: drums and effects. */
function strike(context, peak, time, length) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(peak, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + length);
  gain.gain.linearRampToValueAtTime(0, time + length + 0.01);
  return gain;
}

const filtered = (context, type, frequency, q = 1) => {
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  return filter;
};

/**
 * One sounding note of a song: a chip wave with its envelope, and the lead's delayed vibrato. It
 * answers what a caller needs to silence it early: its gain, its sources and when it ends.
 */
export function playNote(context, destination, { wave, frequency, time, duration, vibrato = false }) {
  const end = time + duration;
  const gain = envelope(context, WAVE_VOLUME[wave], time, end);
  gain.connect(destination);
  const sources = [];
  if (wave === "noise") {
    const source = noise(context);
    const band = filtered(context, "bandpass", frequency, 2);
    source.connect(band).connect(gain);
    sources.push(source);
  } else {
    const source = oscillator(context, wave);
    source.frequency.value = frequency;
    source.connect(gain);
    sources.push(source);
    if (vibrato && duration > VIBRATO_DELAY) {
      const wobble = context.createOscillator();
      wobble.frequency.value = VIBRATO_RATE;
      const depth = context.createGain();
      depth.gain.setValueAtTime(0, time);
      depth.gain.setValueAtTime(0, time + VIBRATO_DELAY);
      depth.gain.linearRampToValueAtTime(VIBRATO_CENTS, Math.min(end, time + VIBRATO_DELAY + 0.1));
      wobble.connect(depth).connect(source.detune);
      sources.push(wobble);
    }
  }
  const stopAt = end + RELEASE * 4;
  for (const source of sources) {
    source.start(time);
    source.stop(stopAt);
  }
  return { gain, sources, end: stopAt };
}

const DRUMS = {
  k: { length: 0.14, play(context, gain, time) {
    const body = context.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(160, time);
    body.frequency.exponentialRampToValueAtTime(45, time + 0.12);
    body.connect(gain);
    return body;
  }, volume: 0.7 },
  s: { length: 0.13, play(context, gain, time) {
    const source = noise(context);
    source.connect(filtered(context, "bandpass", 1800, 0.8)).connect(gain);
    return source;
  }, volume: 0.35 },
  h: { length: 0.04, play(context, gain, time) {
    const source = noise(context);
    source.connect(filtered(context, "highpass", 7000)).connect(gain);
    return source;
  }, volume: 0.16 },
};

/** One drum hit — `k` kick, `s` snare, `h` hat — struck at `time` and left to ring out. */
export function playDrum(context, destination, { drum, time }) {
  const kind = DRUMS[drum];
  const gain = strike(context, kind.volume, time, kind.length);
  gain.connect(destination);
  const source = kind.play(context, gain, time);
  const end = time + kind.length + 0.02;
  source.start(time);
  source.stop(end);
  return { gain, sources: [source], end };
}

/**
 * One layer of a sound effect: a wave or a noise burst whose pitch, or filter, sweeps from `from` to
 * `to` over `duration`, struck at `volume`.
 */
export function playSweep(context, destination, { wave, from, to = from, duration, volume, delay = 0, filter = "bandpass" }, now) {
  const time = now + delay;
  const gain = strike(context, volume, time, duration);
  gain.connect(destination);
  let source;
  if (wave === "noise") {
    source = noise(context);
    const shape = filtered(context, filter, from);
    shape.frequency.setValueAtTime(from, time);
    shape.frequency.exponentialRampToValueAtTime(to, time + duration);
    source.connect(shape).connect(gain);
  } else {
    source = oscillator(context, wave);
    source.frequency.setValueAtTime(from, time);
    source.frequency.exponentialRampToValueAtTime(to, time + duration);
    source.connect(gain);
  }
  source.start(time);
  source.stop(time + duration + 0.02);
  return source;
}
