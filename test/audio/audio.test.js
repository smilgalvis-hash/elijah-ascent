import { test } from "node:test";
import assert from "node:assert/strict";
import { AudioPlayer } from "../../src/audio/audio.js";
import { EFFECTS, EFFECT_NAMES } from "../../src/audio/effects.js";
import { WAVES } from "../../src/audio/schedule.js";
import { testSong } from "../../src/audio/songs/test-song.js";
import { jingles } from "../../src/audio/songs/index.js";
import { FakeAudioContext } from "./fake-audio-context.js";

const C4_EFFECTS = [
  "fire", "charge", "charged-fire", "hit-enemy", "hit-angel", "hurt", "land", "die", "select",
  "weapon-switch", "whirlwind", "living-coal", "trumpet-call", "gate-open", "power-received",
];

/** A player on a fake context whose timer the test drives by hand. */
const harness = () => {
  const contexts = [];
  const player = new AudioPlayer({
    createContext: () => {
      const context = new FakeAudioContext();
      contexts.push(context);
      return context;
    },
    startTimer: () => {},
  });
  return { player, contexts };
};

const masterGain = (player) => player.synthesiser.master.gain;

test("nothing plays, and no AudioContext exists, before the first key press", () => {
  const { player, contexts } = harness();
  player.playSong(testSong);
  player.playJingle(jingles.death);
  player.playEffect("fire");
  player.toggleMute();
  player.toggleMute();
  assert.equal(contexts.length, 0);
  assert.equal(player.unlocked, false);
});

test("the first key press unlocks audio and starts the song asked for", () => {
  const { player, contexts } = harness();
  player.playSong(testSong);
  player.unlock();
  assert.equal(contexts.length, 1);
  const [context] = contexts;
  assert.equal(context.resumeCalls, 1);
  assert.ok(context.started.length > 0, "the song's first notes are scheduled");
  assert.ok(context.started.every((source) => source.startTime >= 0.03));

  player.unlock();
  assert.equal(contexts.length, 1, "a second gesture reuses the context");
  assert.equal(context.resumeCalls, 1, "a running context is not resumed again");
});

test("the player schedules ahead on the AudioContext clock as time passes", () => {
  const { player, contexts } = harness();
  player.unlock();
  player.playSong(testSong);
  const [context] = contexts;
  const first = context.started.length;
  context.currentTime = 1;
  player.pump();
  assert.ok(context.started.length > first);
  assert.ok(context.started.every((source) => source.startTime < 1 + 0.2));
});

test("M toggles mute: the master gain closes and reopens", () => {
  const { player } = harness();
  player.unlock();
  assert.equal(player.toggleMute(), true);
  assert.equal(masterGain(player).target, 0);
  assert.equal(player.toggleMute(), false);
  assert.equal(masterGain(player).target, 1);
});

test("muting before the first key press keeps the game silent once it unlocks", () => {
  const { player } = harness();
  player.toggleMute();
  player.unlock();
  assert.equal(masterGain(player).value, 0);
});

test("every C4 effect name plays", () => {
  assert.deepEqual([...EFFECT_NAMES].sort(), [...C4_EFFECTS].sort());
  const { player, contexts } = harness();
  player.unlock();
  const [context] = contexts;
  for (const name of C4_EFFECTS) {
    const before = context.started.length;
    player.playEffect(name);
    assert.equal(context.started.length - before, EFFECTS[name].length, name);
  }
});

test("every effect is short and uses the chip voice set", () => {
  for (const [name, layers] of Object.entries(EFFECTS)) {
    for (const layer of layers) {
      assert.ok(WAVES.includes(layer.wave), name);
      assert.ok(layer.delay + layer.duration <= 1, name);
    }
  }
});

test("an unknown effect name is an error naming it", () => {
  const { player } = harness();
  assert.throws(() => player.playEffect("sneeze"), /"sneeze"/);
});

test("an effect never cuts the music off", () => {
  const { player, contexts } = harness();
  player.unlock();
  player.playSong(testSong);
  const [context] = contexts;
  const music = [...context.started];
  const stops = music.map((source) => source.stopTime);
  player.playEffect("die");
  assert.deepEqual(music.map((source) => source.stopTime), stops);
});

test("a jingle silences the song's scheduled notes, and the song returns after it", () => {
  const { player, contexts } = harness();
  player.unlock();
  player.playSong(testSong);
  const [context] = contexts;
  context.currentTime = 1;
  player.pump();
  const song = [...context.started];
  player.playJingle(jingles.death);
  const cutAt = 1 + 0.03;
  const laterNotes = song.filter((source) => source.startTime >= cutAt);
  assert.ok(laterNotes.length > 0);
  assert.ok(laterNotes.every((source) => source.stopTime <= cutAt + 0.1), "notes after the jingle starts are cut");

  const jingleEnd = cutAt + 2;
  const beforeReturn = context.started.length;
  context.currentTime = jingleEnd - 0.1;
  player.pump();
  context.currentTime = jingleEnd + 0.1;
  player.pump();
  const returned = context.started.slice(beforeReturn).filter((source) => source.startTime >= jingleEnd);
  assert.ok(returned.length > 0, "the song resumes when the jingle ends");
});

test("stopSong before the first key press forgets the song asked for", () => {
  const { player, contexts } = harness();
  player.playSong(testSong);
  player.stopSong();
  player.unlock();
  assert.equal(contexts[0].started.length, 0);
});
