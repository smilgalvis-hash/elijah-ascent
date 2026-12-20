import { test } from "node:test";
import assert from "node:assert/strict";
import { Jukebox } from "../../src/screens/jukebox.js";
import { Input } from "../../src/engine/input.js";
import { songs, jingles } from "../../src/audio/songs/index.js";
import { EFFECT_NAMES } from "../../src/audio/effects.js";

const recordingPlayer = () => {
  const calls = [];
  return {
    calls,
    playSong(song) { calls.push(["playSong", song.title]); },
    stopSong() { calls.push(["stopSong"]); },
    playJingle(song) { calls.push(["playJingle", song.title]); },
    playEffect(name) { calls.push(["playEffect", name]); },
  };
};

const recordingScreen = () => {
  const texts = [];
  return { texts, fillRectangle() {}, drawText(text) { texts.push(text); } };
};

const tap = (jukebox, input, code) => {
  input.keyDown(code);
  input.step();
  jukebox.update(input);
  input.keyUp(code);
  input.step();
  jukebox.update(input);
};

test("the jukebox lists every registered song, jingle and effect", () => {
  const jukebox = new Jukebox({ player: recordingPlayer() });
  jukebox.enter({});
  assert.equal(jukebox.entries.length, Object.keys(songs).length + Object.keys(jingles).length + EFFECT_NAMES.length);
  assert.deepEqual(jukebox.entries.filter((entry) => entry.kind === "effect").map((entry) => entry.id), [...EFFECT_NAMES]);
});

test("Z plays the chosen entry through the player and X stops", () => {
  const player = recordingPlayer();
  const jukebox = new Jukebox({ player });
  const input = new Input();
  jukebox.enter({});
  tap(jukebox, input, "KeyZ");
  Object.keys(songs).forEach(() => tap(jukebox, input, "ArrowDown"));
  tap(jukebox, input, "KeyZ");
  tap(jukebox, input, "KeyX");
  assert.deepEqual(player.calls, [["playSong", Object.values(songs)[0].title], ["playJingle", Object.values(jingles)[0].title], ["stopSong"]]);
});

test("every effect in the jukebox plays", () => {
  const player = recordingPlayer();
  const jukebox = new Jukebox({ player });
  const input = new Input();
  jukebox.enter({});
  for (let index = 0; index < jukebox.entries.length; index += 1) {
    tap(jukebox, input, "KeyZ");
    tap(jukebox, input, "ArrowDown");
  }
  const played = player.calls.filter(([call]) => call === "playEffect").map(([, name]) => name);
  assert.deepEqual(played, [...EFFECT_NAMES]);
  assert.equal(jukebox.selected, 0, "the list wraps back to the top");
});

test("the list scrolls to keep the chosen entry on screen", () => {
  const jukebox = new Jukebox({ player: recordingPlayer() });
  const input = new Input();
  jukebox.enter({});
  tap(jukebox, input, "ArrowUp");
  assert.equal(jukebox.selected, jukebox.entries.length - 1);
  const screen = recordingScreen();
  jukebox.draw(screen);
  assert.ok(screen.texts.includes(jukebox.entries.at(-1).label.toUpperCase()));
  assert.ok(screen.texts.includes(`${jukebox.entries.length}/${jukebox.entries.length}`));
});

test("leaving the jukebox stops its song", () => {
  const player = recordingPlayer();
  const jukebox = new Jukebox({ player });
  jukebox.enter({});
  jukebox.exit();
  assert.deepEqual(player.calls, [["stopSong"]]);
});
