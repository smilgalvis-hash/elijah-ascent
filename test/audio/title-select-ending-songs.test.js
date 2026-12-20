import { test } from "node:test";
import assert from "node:assert/strict";
import { aProphetWaits } from "../../src/audio/songs/a-prophet-waits.js";
import { threeTrials, THREE_TRIALS_CHORDS } from "../../src/audio/songs/three-trials.js";
import { theGatesOfPearl, GATES_OF_PEARL_CHORDS, SOFT_FROM_BAR } from "../../src/audio/songs/the-gates-of-pearl.js";
import { songs } from "../../src/audio/songs/index.js";
import { parseNotes, TICKS_PER_BEAT } from "../../src/audio/note-parser.js";
import { compileSong, eventsInWindow, BEATS_PER_BAR } from "../../src/audio/schedule.js";

const BAR = TICKS_PER_BEAT * BEATS_PER_BAR;
const C_MAJOR = ["C", "D", "E", "F", "G", "A", "B"];
const A_MINOR = [...C_MAJOR, "G#"];
const F_MAJOR = ["F", "G", "A", "A#", "C", "D", "E"];

const pitchClass = (pitch) => pitch.replace(/\d/, "");

/** A channel's notes with the bar each starts in, counted from 1. */
const notesByBar = (notes) => {
  let tick = 0;
  return parseNotes(notes).flatMap((event) => {
    const bar = Math.floor(tick / BAR) + 1;
    tick += event.ticks;
    return event.kind === "rest" ? [] : [{ ...event, bar }];
  });
};

const everyChannelIs = (song, bars) => {
  for (const [name, { notes }] of Object.entries(song.channels)) {
    assert.equal(parseNotes(notes).reduce((total, event) => total + event.ticks, 0), bars * BAR, `${song.title}, ${name}`);
  }
};

const pitchedChannels = (song) => Object.values(song.channels).filter(({ wave }) => wave !== "noise");

test("BR10.3 — the three songs are registered by the ids the screens play them under", () => {
  assert.equal(songs["a-prophet-waits"], aProphetWaits);
  assert.equal(songs["three-trials"], threeTrials);
  assert.equal(songs["the-gates-of-pearl"], theGatesOfPearl);
  for (const song of [aProphetWaits, threeTrials, theGatesOfPearl]) assert.doesNotThrow(() => compileSong(song), song.title);
});

test("BR10.3 — `a-prophet-waits` is in C major at 100 bpm and loops every eight bars", () => {
  assert.equal(aProphetWaits.tempo, 100);
  assert.equal(aProphetWaits.loopFromBar, 1);
  everyChannelIs(aProphetWaits, 8);
  for (const { notes } of pitchedChannels(aProphetWaits)) {
    for (const note of notesByBar(notes)) assert.ok(C_MAJOR.includes(pitchClass(note.pitch)), `bar ${note.bar}: ${note.pitch}`);
  }
  assert.equal(pitchClass(parseNotes(aProphetWaits.channels.bass.notes)[0].pitch), "C", "it opens on C");
  assert.equal(notesByBar(aProphetWaits.channels.lead.notes).at(-1).pitch, "C5", "the lead comes home to C");
});

test("BR10.3 — `three-trials` is in A minor at 112 bpm, twelve bars that roll in eighths", () => {
  assert.equal(threeTrials.tempo, 112);
  assert.equal(threeTrials.loopFromBar, 1);
  assert.equal(THREE_TRIALS_CHORDS.length, 12);
  everyChannelIs(threeTrials, 12);
  for (const { notes } of pitchedChannels(threeTrials)) {
    for (const note of notesByBar(notes)) assert.ok(A_MINOR.includes(pitchClass(note.pitch)), `bar ${note.bar}: ${note.pitch}`);
  }
  assert.equal(pitchClass(parseNotes(threeTrials.channels.bass.notes)[0].pitch), "A", "it opens on A");
  assert.ok(parseNotes(threeTrials.channels.roll.notes).every((event) => event.ticks === BAR / 8), "the chords roll in eighths");
});

test("BR10.3 — `three-trials` resolves to C major in its last bar", () => {
  assert.equal(THREE_TRIALS_CHORDS.at(-1), "C");
  for (const channel of ["lead", "roll", "bass"]) {
    const lastBar = notesByBar(threeTrials.channels[channel].notes).filter((note) => note.bar === 12);
    assert.ok(lastBar.length > 0, channel);
    for (const note of lastBar) assert.ok(["C", "E", "G"].includes(pitchClass(note.pitch)), `${channel}: ${note.pitch}`);
  }
  assert.equal(pitchClass(notesByBar(threeTrials.channels.bass.notes).find((note) => note.bar === 12).pitch), "C");
});

test("BR10.3 — `the-gates-of-pearl` is in F major at 84 bpm, with climbing arpeggios", () => {
  assert.equal(theGatesOfPearl.tempo, 84);
  everyChannelIs(theGatesOfPearl, 16);
  for (const { notes } of pitchedChannels(theGatesOfPearl)) {
    for (const note of notesByBar(notes)) assert.ok(F_MAJOR.includes(pitchClass(note.pitch)), `bar ${note.bar}: ${note.pitch}`);
  }
  const firstBar = notesByBar(theGatesOfPearl.channels.arpeggio.notes).filter((note) => note.bar === 1);
  assert.equal(firstBar.length, 16, "sixteenths");
  assert.deepEqual(firstBar.slice(0, 4).map((note) => note.pitch), ["F4", "A4", "C5", "F5"], "the F chord, climbing");
  assert.equal(GATES_OF_PEARL_CHORDS[0], "F");
  assert.equal(GATES_OF_PEARL_CHORDS.at(-1), "F");
});

test("BR10.3 — `the-gates-of-pearl` plays through once, then loops softly: no lead and no drums", () => {
  assert.equal(theGatesOfPearl.loopFromBar, SOFT_FROM_BAR);
  const soft = (channel) => notesByBar(theGatesOfPearl.channels[channel].notes).filter((note) => note.bar >= SOFT_FROM_BAR);
  assert.ok(notesByBar(theGatesOfPearl.channels.lead.notes).length > 0, "the first pass sings");
  assert.deepEqual(soft("lead"), []);
  assert.deepEqual(soft("drums"), []);
  assert.ok(soft("arpeggio").length > 0 && soft("bass").length > 0 && soft("echo").length > 0);

  const compiled = compileSong(theGatesOfPearl);
  const loopLength = compiled.length - compiled.loopStart;
  const secondPass = eventsInWindow(compiled, compiled.length, compiled.length + loopLength);
  assert.ok(secondPass.length > 0);
  assert.ok(secondPass.every((event) => event.channel !== "lead" && event.channel !== "drums"), "every later pass is the soft half");
});
