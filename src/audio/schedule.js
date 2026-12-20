import { parseNotes, ticksToSeconds, TICKS_PER_BEAT } from "./note-parser.js";

/** Songs are in 4/4: `loopFromBar` counts bars of four beats. */
export const BEATS_PER_BAR = 4;
const TICKS_PER_BAR = TICKS_PER_BEAT * BEATS_PER_BAR;

/** The chip voice set a C4 channel may name (BR2.1). */
export const WAVES = Object.freeze(["pulse12", "pulse25", "pulse50", "triangle", "sawtooth", "noise"]);

/** Equal-tempered frequency of a MIDI note number, A4 (69) at 440 Hz. */
export function frequencyOf(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

const compiled = new WeakMap();

/**
 * A C4 song turned into timed events: every channel's notes and drums at whole-tick positions, the
 * song's length, and where its loop starts.
 */
export function compileSong(song) {
  if (compiled.has(song)) return compiled.get(song);
  const name = song.title ?? "untitled song";
  const channels = Object.entries(song.channels).map(([channel, { wave, notes }]) => {
    if (!WAVES.includes(wave)) throw new Error(`Song "${name}", channel "${channel}": unknown wave "${wave}"`);
    const events = [];
    let tick = 0;
    for (const event of parseNotes(notes, { tempo: song.tempo, song: name, channel })) {
      if (event.kind !== "rest") {
        events.push({ tick, ticks: event.ticks, kind: event.kind, drum: event.drum,
          frequency: event.kind === "note" ? frequencyOf(event.midi) : undefined, channel, wave });
      }
      tick += event.ticks;
    }
    return { events, ticks: tick };
  });
  const length = Math.max(0, ...channels.map((channel) => channel.ticks));
  const loopFromBar = song.loopFromBar ?? 1;
  const loopStart = (loopFromBar - 1) * TICKS_PER_BAR;
  if (!(loopStart >= 0 && loopStart < length)) {
    throw new Error(`Song "${name}": loopFromBar ${loopFromBar} is outside its ${Math.ceil(length / TICKS_PER_BAR)} bars`);
  }
  const events = channels.flatMap((channel) => channel.events).sort((a, b) => a.tick - b.tick);
  const result = { title: name, tempo: song.tempo, length, loopStart, events };
  compiled.set(song, result);
  return result;
}

/**
 * Every event that starts in `[from, to)` ticks of elapsed playing time, the song unrolled so that
 * after its first pass it repeats from `loopStart`, each pass starting where the last one ends.
 * `at` is the elapsed tick an event starts on.
 */
export function eventsInWindow(song, from, to, { loop = true } = {}) {
  const found = [];
  const loopLength = song.length - song.loopStart;
  const pass = (passStart, contentStart) => {
    for (const event of song.events) {
      if (event.tick < contentStart) continue;
      const at = passStart + event.tick - contentStart;
      if (at >= from && at < to) found.push({ ...event, at });
    }
  };
  if (from < song.length) pass(0, 0);
  if (!loop) return found;
  const first = Math.max(1, Math.floor((from - song.length) / loopLength) + 1);
  for (let index = first; song.length + (index - 1) * loopLength < to; index += 1) {
    pass(song.length + (index - 1) * loopLength, song.loopStart);
  }
  return found;
}

/**
 * One song placed on the AudioContext clock: from `startTime` it plays from elapsed tick `offset`,
 * and hands out its events window by window so each is scheduled exactly once.
 */
export class Playback {
  constructor(song, { startTime, offset = 0, loop = true }) {
    this.song = compileSong(song);
    this.startTime = startTime;
    this.offset = offset;
    this.loop = loop;
    this.scheduledUntil = startTime;
  }

  get ticksPerSecond() {
    return (this.song.tempo * TICKS_PER_BEAT) / 60;
  }

  /** The elapsed tick sounding at `time`; before `startTime` it is the tick the song will start on. */
  positionAt(time) {
    return this.offset + Math.max(0, time - this.startTime) * this.ticksPerSecond;
  }

  /** When a play-once song finishes; a looping song never does. */
  get endTime() {
    if (this.loop) return Infinity;
    return this.startTime + ticksToSeconds(this.song.length - this.offset, this.song.tempo);
  }

  /** Halts at `time` and continues from the same tick at `resumeTime`; whatever was handed out after `time` is handed out again. */
  pause(time, resumeTime) {
    this.offset = this.positionAt(time);
    this.startTime = resumeTime;
    this.scheduledUntil = Math.min(this.scheduledUntil, time);
  }

  /** The events starting between the last call and `until`, each with its start `time` and `duration` in seconds. */
  take(until) {
    const from = Math.max(this.scheduledUntil, this.startTime);
    if (until <= from) return [];
    this.scheduledUntil = until;
    const { tempo } = this.song;
    return eventsInWindow(this.song, this.positionAt(from), this.positionAt(until), { loop: this.loop })
      .map((event) => ({
        ...event,
        time: this.startTime + ticksToSeconds(event.at - this.offset, tempo),
        duration: ticksToSeconds(event.ticks, tempo),
      }));
  }
}

/**
 * What the music does over time: the background song, and a jingle that interrupts it and hands it
 * back at the tick it paused on (BR2.4).
 *
 * Each command answers the voice groups — `song`, `jingle` — whose already-scheduled sound must be
 * silenced from its `time`, because their events from then on are handed out again.
 */
export class Sequencer {
  constructor() {
    this.song = null;
    this.jingle = null;
  }

  playSong(song, time) {
    const startTime = this.jingle && this.jingle.endTime > time ? this.jingle.endTime : time;
    this.song = new Playback(song, { startTime, loop: true });
    return ["song"];
  }

  stopSong() {
    this.song = null;
    return ["song"];
  }

  playJingle(song, time) {
    this.jingle = new Playback(song, { startTime: time, loop: false });
    this.song?.pause(time, this.jingle.endTime);
    return ["song", "jingle"];
  }

  /** Every music event starting before `until` not yet handed out, in time order, each tagged with its `group`. */
  take(until) {
    const events = [];
    if (this.jingle) {
      events.push(...this.jingle.take(until).map((event) => ({ ...event, group: "jingle" })));
      if (this.jingle.endTime <= until) this.jingle = null;
    }
    if (this.song) events.push(...this.song.take(until).map((event) => ({ ...event, group: "song" })));
    return events.sort((a, b) => a.time - b.time);
  }
}
