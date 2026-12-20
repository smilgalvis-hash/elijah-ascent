import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNotes, TICKS_PER_BEAT } from "../../src/audio/note-parser.js";

test("parseNotes reads a note, a rest and a dotted sharp with their durations at 120 bpm", () => {
  const events = parseNotes("C4:8 r:4 G#3:4.");
  assert.equal(events.length, 3);
  assert.deepEqual(
    events.map(({ kind, pitch, duration }) => ({ kind, pitch, duration })),
    [
      { kind: "note", pitch: "C4", duration: 0.25 },
      { kind: "rest", pitch: undefined, duration: 0.5 },
      { kind: "note", pitch: "G#3", duration: 0.75 },
    ],
  );
  assert.equal(events[0].midi, 60);
  assert.equal(events[2].midi, 56);
});

test("durations follow the tempo", () => {
  const [whole] = parseNotes("A4:1", { tempo: 60 });
  assert.equal(whole.duration, 4);
  assert.equal(whole.ticks, 4 * TICKS_PER_BEAT);
  const [sixteenth] = parseNotes("A4:16.", { tempo: 60 });
  assert.equal(sixteenth.duration, 0.375);
});

test("drums are k, s and h", () => {
  const events = parseNotes("k:8 h:8 s:4");
  assert.deepEqual(events.map((event) => [event.kind, event.drum, event.duration]), [
    ["drum", "k", 0.25],
    ["drum", "h", 0.25],
    ["drum", "s", 0.5],
  ]);
});

test("a tie holds a note into the next one of the same pitch", () => {
  const events = parseNotes("E4:4~ E4:8 D4:8");
  assert.equal(events.length, 2);
  assert.equal(events[0].pitch, "E4");
  assert.equal(events[0].duration, 0.75);
  assert.equal(events[1].pitch, "D4");
});

test("an empty channel has no events", () => {
  assert.deepEqual(parseNotes("   "), []);
});

test("a parse error names the song, the channel and the token", () => {
  const where = { song: "The Garden Gate", channel: "lead" };
  for (const token of ["H4:8", "C4:3", "C4", "x:8", "C#:4", "C4:8.."]) {
    assert.throws(
      () => parseNotes(`C4:8 ${token} D4:8`, where),
      (error) => error.message.includes('"The Garden Gate"') && error.message.includes('"lead"')
        && error.message.includes(`"${token}"`),
      token,
    );
  }
});

test("a tie into a different pitch, or into nothing, is an error naming the token", () => {
  assert.throws(() => parseNotes("C4:4~ D4:4", { song: "S", channel: "bass" }), /"C4:4~"/);
  assert.throws(() => parseNotes("C4:4~", { song: "S", channel: "bass" }), /"C4:4~"/);
});
