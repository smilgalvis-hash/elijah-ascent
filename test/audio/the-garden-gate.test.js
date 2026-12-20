import { test } from "node:test";
import assert from "node:assert/strict";
import { theGardenGate } from "../../src/audio/songs/the-garden-gate.js";
import { songs } from "../../src/audio/songs/index.js";
import { parseNotes, TICKS_PER_BEAT } from "../../src/audio/note-parser.js";
import { compileSong, BEATS_PER_BAR } from "../../src/audio/schedule.js";

const BAR = TICKS_PER_BEAT * BEATS_PER_BAR;
const G_MAJOR = new Set(["G", "A", "B", "C", "D", "E", "F#"]);

test("AC7.4 — the Garden Gate's song is registered as `the-garden-gate`", () => {
  assert.equal(songs["the-garden-gate"], theGardenGate);
});

test("AC7.4 — 140 bpm, a flute-like lead, a counter-melody, a triangle bass and drums, each 16 bars, looping from the first", () => {
  assert.equal(theGardenGate.tempo, 140);
  assert.equal(theGardenGate.loopFromBar, 1);
  const waves = Object.fromEntries(Object.entries(theGardenGate.channels).map(([name, { wave }]) => [name, wave]));
  assert.deepEqual(waves, { lead: "pulse25", counter: "pulse12", bass: "triangle", drums: "noise" });
  for (const [name, { notes }] of Object.entries(theGardenGate.channels)) {
    const ticks = parseNotes(notes).reduce((total, event) => total + event.ticks, 0);
    assert.equal(ticks, 16 * BAR, name);
  }
  assert.equal(compileSong(theGardenGate).length, 16 * BAR);
});

test("AC7.4 — every pitch is from G major, and the bass walks from its last bar back into the first", () => {
  for (const [name, { notes }] of Object.entries(theGardenGate.channels)) {
    for (const event of parseNotes(notes)) {
      if (event.kind === "note") assert.ok(G_MAJOR.has(event.pitch.replace(/\d/, "")), `${name}: ${event.pitch}`);
    }
  }
  const bass = parseNotes(theGardenGate.channels.bass.notes);
  assert.equal(bass[0].pitch, "G2", "it opens on the tonic");
  assert.equal(bass.at(-1).midi + 1, bass[0].midi, "the leading tone steps up into the loop");
});

test("the second half lifts: the lead sits higher in bars 9–16 than in bars 1–8", () => {
  const lead = parseNotes(theGardenGate.channels.lead.notes);
  let tick = 0;
  const halves = [[], []];
  for (const event of lead) {
    if (event.kind === "note") halves[tick < 8 * BAR ? 0 : 1].push(event.midi);
    tick += event.ticks;
  }
  const mean = (values) => values.reduce((total, value) => total + value, 0) / values.length;
  assert.ok(mean(halves[1]) > mean(halves[0]) + 2);
});
