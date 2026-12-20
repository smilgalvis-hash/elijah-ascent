import { test } from "node:test";
import assert from "node:assert/strict";
import { compileSong, eventsInWindow, frequencyOf, Playback, Sequencer, BEATS_PER_BAR } from "../../src/audio/schedule.js";
import { TICKS_PER_BEAT, ticksToSeconds } from "../../src/audio/note-parser.js";
import { testSong } from "../../src/audio/songs/test-song.js";
import { songs, jingles } from "../../src/audio/songs/index.js";

const BAR = TICKS_PER_BEAT * BEATS_PER_BAR;

/** Plays a playback forward in look-ahead windows of an awkward size, as the player's timer does. */
const takeInWindows = (source, until, window = 0.137) => {
  const events = [];
  for (let time = window; time < until + window; time += window) events.push(...source.take(Math.min(time, until)));
  return events;
};

const key = (event) => `${event.channel}@${event.at}`;

test("frequencies are equal-tempered around A4 = 440 Hz", () => {
  assert.equal(frequencyOf(69), 440);
  assert.equal(frequencyOf(81), 880);
  assert.ok(Math.abs(frequencyOf(60) - 261.6256) < 1e-4);
});

test("the test song is four whole bars, every channel the same length", () => {
  const song = compileSong(testSong);
  assert.equal(song.length, 4 * BAR);
  assert.equal(ticksToSeconds(song.length, testSong.tempo), 8);
  for (const [channel, { notes }] of Object.entries(testSong.channels)) {
    const one = compileSong({ title: channel, tempo: 120, channels: { [channel]: { wave: "noise", notes } } });
    assert.equal(one.length, 4 * BAR, channel);
  }
});

test("each loop of the 4-bar test song starts exactly one loop length after the previous one", () => {
  const playback = new Playback(testSong, { startTime: 0 });
  const events = takeInWindows(playback, 4 * 8);
  const firstPass = events.filter((event) => event.time < 8);
  assert.ok(firstPass.length > 0);
  for (let loop = 1; loop < 4; loop += 1) {
    const pass = events.filter((event) => event.time >= loop * 8 && event.time < (loop + 1) * 8);
    assert.deepEqual(
      pass.map((event) => [event.channel, event.time, event.duration, event.frequency, event.drum]),
      firstPass.map((event) => [event.channel, event.time + loop * 8, event.duration, event.frequency, event.drum]),
      `loop ${loop}`,
    );
    assert.equal(pass[0].time, loop * 8);
  }
  // The bass has no rests: across every loop boundary each note ends exactly where the next begins.
  const bass = events.filter((event) => event.channel === "bass");
  for (let index = 1; index < bass.length; index += 1) {
    assert.equal(bass[index - 1].time + bass[index - 1].duration, bass[index].time, `bass note ${index}`);
  }
  assert.equal(new Set(events.map(key)).size, events.length, "no event is scheduled twice");
});

test("a song loops from loopFromBar, without a gap or an overlap", () => {
  const song = { title: "Intro and loop", tempo: 120, loopFromBar: 2, channels: { bass: { wave: "triangle", notes: "C3:1 D3:1 E3:1" } } };
  const events = eventsInWindow(compileSong(song), 0, 9 * BAR);
  assert.deepEqual(events.map((event) => [event.at / BAR, Math.round(event.frequency)]), [
    [0, 131], [1, 147], [2, 165], [3, 147], [4, 165], [5, 147], [6, 165], [7, 147], [8, 165],
  ]);
});

test("a song plays from its first bar again when loopFromBar is missing, and a loop outside the song is an error", () => {
  const notes = { bass: { wave: "triangle", notes: "C3:1 D3:1" } };
  assert.equal(compileSong({ title: "a", tempo: 120, channels: notes }).loopStart, 0);
  assert.throws(() => compileSong({ title: "Short", tempo: 120, loopFromBar: 3, channels: notes }), /"Short": loopFromBar 3/);
  assert.throws(() => compileSong({ title: "Odd", tempo: 120, channels: { lead: { wave: "organ", notes: "C4:4" } } }),
    /"Odd", channel "lead": unknown wave "organ"/);
});

test("a jingle pauses the song, and the song resumes at exactly the position it paused", () => {
  const sequencer = new Sequencer();
  sequencer.playSong(testSong, 0);
  const pausedAt = 3.3;
  const before = takeInWindows(sequencer, pausedAt).map((event) => ({ ...event }));
  const paused = sequencer.song.positionAt(pausedAt);
  sequencer.playJingle(jingles["stage-start"], pausedAt);
  const jingleEnd = pausedAt + ticksToSeconds(compileSong(jingles["stage-start"]).length, jingles["stage-start"].tempo);
  const after = [];
  for (let time = pausedAt + 0.1; time < 30; time += 0.1) after.push(...sequencer.take(time));

  assert.equal(sequencer.song.startTime, jingleEnd);
  assert.equal(sequencer.song.positionAt(jingleEnd), paused);
  const jingleEvents = after.filter((event) => event.group === "jingle");
  assert.ok(jingleEvents.length > 0);
  assert.ok(jingleEvents.every((event) => event.time >= pausedAt && event.time < jingleEnd));
  const songAfter = after.filter((event) => event.group === "song");
  assert.ok(songAfter.every((event) => event.time >= jingleEnd), "the song stays silent while the jingle plays");
  for (const event of songAfter) {
    assert.ok(Math.abs(event.time - (jingleEnd + ticksToSeconds(event.at - paused, testSong.tempo))) < 1e-9);
  }

  // Before and after together are the uninterrupted song: nothing skipped, nothing played twice.
  const last = songAfter.at(-1).at;
  const uninterrupted = eventsInWindow(compileSong(testSong), 0, last + 1).map(key);
  assert.deepEqual([...before, ...songAfter].map(key), uninterrupted);
});

test("events already scheduled past the pause are handed out again after the jingle", () => {
  const sequencer = new Sequencer();
  sequencer.playSong(testSong, 0);
  const lookedAhead = sequencer.take(2.6);
  const silenced = sequencer.playJingle(jingles.death, 2.25);
  assert.deepEqual(silenced, ["song", "jingle"]);
  const cut = lookedAhead.filter((event) => event.time >= 2.25).map(key);
  assert.ok(cut.length > 0);
  const resumed = sequencer.take(10).filter((event) => event.group === "song").map(key);
  assert.deepEqual(resumed.slice(0, cut.length), cut);
});

test("a song started during a jingle waits for it, and a stopped song does not return", () => {
  const sequencer = new Sequencer();
  sequencer.playJingle(jingles.death, 1);
  const jingleEnd = 1 + 2;
  sequencer.playSong(songs["test-song"], 1.5);
  const events = sequencer.take(6);
  assert.ok(events.filter((event) => event.group === "song").every((event) => event.time >= jingleEnd));
  assert.equal(events.find((event) => event.group === "song").time, jingleEnd);

  sequencer.playJingle(jingles["angel-defeated"], 6);
  sequencer.stopSong(6.5);
  assert.ok(sequencer.take(20).every((event) => event.group === "jingle"));
});

test("a jingle interrupting a jingle keeps the song's paused position", () => {
  const sequencer = new Sequencer();
  sequencer.playSong(testSong, 0);
  sequencer.take(1);
  sequencer.playJingle(jingles.death, 1);
  const paused = sequencer.song.offset;
  sequencer.take(1.5);
  sequencer.playJingle(jingles["stage-start"], 1.5);
  assert.equal(sequencer.song.offset, paused);
  assert.equal(sequencer.song.startTime, sequencer.jingle.endTime);
});

test("every registered song and jingle compiles", () => {
  for (const [id, song] of Object.entries({ ...songs, ...jingles })) {
    assert.doesNotThrow(() => compileSong(song), id);
  }
});

test("the jingles have the lengths BR2.8 gives them", () => {
  const bars = (song) => compileSong(song).length / BAR;
  assert.equal(bars(jingles["stage-start"]), 2);
  assert.equal(bars(jingles.death), 1);
  assert.equal(bars(jingles["power-received"]), 4);
  assert.equal(bars(jingles["angel-defeated"]), 2);
  const deathLead = compileSong(jingles.death).events.filter((event) => event.channel === "lead");
  assert.ok(deathLead.every((event, index) => index === 0 || event.frequency < deathLead[index - 1].frequency), "death falls");
});
