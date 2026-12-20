import { test } from "node:test";
import assert from "node:assert/strict";
import { beforeTheThrone } from "../../src/audio/songs/before-the-throne.js";
import { songs } from "../../src/audio/songs/index.js";
import { parseNotes, TICKS_PER_BEAT } from "../../src/audio/note-parser.js";
import { compileSong, BEATS_PER_BAR } from "../../src/audio/schedule.js";
import { BATTLE_SONG_ID } from "../../src/angels/chamber.js";

const BAR = TICKS_PER_BEAT * BEATS_PER_BAR;
const D_MINOR = new Set(["D", "E", "F", "G", "A", "A#", "C", "C#"]);

test("BR6.6 — the battle song is registered under the id the chamber plays", () => {
  assert.equal(songs[BATTLE_SONG_ID], beforeTheThrone);
});

test("BR6.6 — six channels at 168 bpm, each eight bars long, looping from the first", () => {
  assert.equal(beforeTheThrone.tempo, 168);
  assert.equal(beforeTheThrone.loopFromBar, 1);
  const channels = Object.entries(beforeTheThrone.channels);
  assert.equal(channels.length, 6);
  for (const [name, { notes }] of channels) {
    const ticks = parseNotes(notes).reduce((total, event) => total + event.ticks, 0);
    assert.equal(ticks, 8 * BAR, name);
  }
  assert.equal(compileSong(beforeTheThrone).length, 8 * BAR);
});

test("BR6.6 — every pitch is from D minor, its raised seventh included", () => {
  for (const [name, { notes }] of Object.entries(beforeTheThrone.channels)) {
    for (const event of parseNotes(notes)) {
      if (event.kind === "note") assert.ok(D_MINOR.has(event.pitch.replace(/\d/, "")), `${name}: ${event.pitch}`);
    }
  }
  const bass = parseNotes(beforeTheThrone.channels.bass.notes);
  assert.equal(bass[0].pitch, "D2", "it opens on the tonic");
});
