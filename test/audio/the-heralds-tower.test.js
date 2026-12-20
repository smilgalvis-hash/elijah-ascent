import { test } from "node:test";
import assert from "node:assert/strict";
import { theHeraldsTower, thirdBelow, E_FLAT_MAJOR, F_MAJOR } from "../../src/audio/songs/the-heralds-tower.js";
import { songs } from "../../src/audio/songs/index.js";
import { parseNotes, TICKS_PER_BEAT } from "../../src/audio/note-parser.js";
import { compileSong, eventsInWindow, BEATS_PER_BAR } from "../../src/audio/schedule.js";
import { heraldsTower } from "../../src/stages/gabriel/heralds-tower.js";
import { StageScene, DEATH_STEPS } from "../../src/world/stage-scene.js";
import { createProgress } from "../../src/engine/progress.js";
import { Input } from "../../src/engine/input.js";

const BAR = TICKS_PER_BEAT * BEATS_PER_BAR;
const pitchClass = (event) => event.pitch.replace(/\d/, "");

/** A channel's notes with the bar each starts in, counted from 1. */
const notesByBar = (notes) => {
  let tick = 0;
  return parseNotes(notes).flatMap((event) => {
    const bar = Math.floor(tick / BAR) + 1;
    tick += event.ticks;
    return event.kind === "note" ? [{ ...event, bar }] : [];
  });
};

test("AC9.4 — the stage song is registered and is the Herald's Tower's own", () => {
  assert.equal(songs["the-heralds-tower"], theHeraldsTower);
  assert.equal(heraldsTower.song, theHeraldsTower);
});

test("AC9.4 — the stage plays its song on entry and again after a death", () => {
  const played = [];
  const audio = { playSong: (song) => played.push(song), playJingle() {}, playEffect() {}, stopSong() {} };
  const scene = new StageScene({ audio, progress: createProgress(null), random: () => 0.5 });
  scene.enter({ stageId: "gabriel" });
  assert.deepEqual(played, [theHeraldsTower]);
  scene.player.health = 0;
  const input = new Input();
  for (let step = 0; step < DEATH_STEPS + 2; step += 1) {
    input.step();
    scene.update(input);
  }
  assert.deepEqual(played, [theHeraldsTower, theHeraldsTower]);
});

test("AC9.4 — 132 bpm, a pulse50 lead, pulse25 harmony, triangle bass and noise drums, each 16 bars, looping cleanly from bar 1", () => {
  assert.equal(theHeraldsTower.tempo, 132);
  assert.equal(theHeraldsTower.loopFromBar, 1);
  const waves = Object.fromEntries(Object.entries(theHeraldsTower.channels).map(([name, { wave }]) => [name, wave]));
  assert.deepEqual(waves, { lead: "pulse50", harmony: "pulse25", bass: "triangle", drums: "noise" });
  for (const [name, { notes }] of Object.entries(theHeraldsTower.channels)) {
    assert.equal(parseNotes(notes).reduce((total, event) => total + event.ticks, 0), 16 * BAR, name);
  }
  const compiled = compileSong(theHeraldsTower);
  assert.equal(compiled.length, 16 * BAR);
  const firstPass = eventsInWindow(compiled, 0, BAR).map((event) => [event.at, event.channel, event.frequency]);
  const secondPass = eventsInWindow(compiled, 16 * BAR, 17 * BAR).map((event) => [event.at - 16 * BAR, event.channel, event.frequency]);
  assert.deepEqual(secondPass, firstPass, "the loop starts again exactly on bar 1");
});

test("AC9.4 — E-flat major for twelve bars, then a step up into F major for the last four", () => {
  for (const channel of ["lead", "harmony", "bass"]) {
    for (const note of notesByBar(theHeraldsTower.channels[channel].notes)) {
      const key = note.bar <= 12 ? E_FLAT_MAJOR : F_MAJOR;
      assert.ok(key.includes(pitchClass(note)), `${channel}, bar ${note.bar}: ${note.pitch}`);
    }
  }
  const bass = parseNotes(theHeraldsTower.channels.bass.notes);
  assert.equal(bass[0].pitch, "D#2", "it opens on E-flat");
  assert.equal(notesByBar(theHeraldsTower.channels.bass.notes).find((note) => note.bar === 13).pitch, "F2", "bar 13 lands on F");
});

test("AC9.4 — the harmony moves a third beneath the lead, note for note, and the drums roll on the snare", () => {
  const lead = notesByBar(theHeraldsTower.channels.lead.notes);
  const harmony = notesByBar(theHeraldsTower.channels.harmony.notes);
  assert.equal(harmony.length, lead.length);
  lead.forEach((note, index) => {
    assert.equal(harmony[index].ticks, note.ticks);
    assert.ok([3, 4].includes(note.midi - harmony[index].midi), `bar ${note.bar}: ${note.pitch} over ${harmony[index].pitch}`);
  });
  assert.equal(thirdBelow("C5:4 r:4", E_FLAT_MAJOR), "G#4:4 r:4");
  assert.match(theHeraldsTower.channels.drums.notes, /(s:16 ){4}/, "a snare roll");
});
