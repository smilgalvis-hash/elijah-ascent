import { test } from "node:test";
import assert from "node:assert/strict";
import { SceneManager } from "../../src/engine/scenes.js";
import { readBootParameters } from "../../src/engine/boot-parameters.js";

const recordingScreen = () => {
  const texts = [];
  return {
    texts,
    fillRectangle() {},
    drawText(text) { texts.push(text); },
  };
};

const recordingScene = (log, name) => ({
  enter(parameters) { log.push([name, "enter", parameters]); },
  update() { log.push([name, "update"]); },
  draw() { log.push([name, "draw"]); },
  exit() { log.push([name, "exit"]); },
});

test("changing scene exits the old one and enters the new one with its parameters", () => {
  const log = [];
  const scenes = new SceneManager();
  scenes.register("title", () => recordingScene(log, "title"));
  scenes.register("stage", () => recordingScene(log, "stage"));
  scenes.change("title");
  scenes.update({});
  scenes.change("stage", { stageId: "kerubiel" });
  scenes.draw(recordingScreen());
  assert.deepEqual(log, [
    ["title", "enter", {}],
    ["title", "update"],
    ["title", "exit"],
    ["stage", "enter", { stageId: "kerubiel" }],
    ["stage", "draw"],
  ]);
  assert.equal(scenes.currentId, "stage");
});

test("an unknown scene shows the unknown-scene message instead of failing silently", () => {
  const scenes = new SceneManager();
  scenes.register("title", () => recordingScene([], "title"));
  scenes.change("unknown");
  const screen = recordingScreen();
  scenes.update({});
  scenes.draw(screen);
  assert.deepEqual(screen.texts, ["UNKNOWN SCENE: unknown"]);
});

test("an unknown id too long for one line wraps instead of running off the screen", () => {
  const scenes = new SceneManager();
  scenes.change("a-very-long-scene-identifier-for-layout");
  const screen = recordingScreen();
  scenes.draw(screen);
  assert.deepEqual(screen.texts, ["UNKNOWN SCENE: a-very-long-scene", "-identifier-for-layout"]);
});

test("a scene may be registered only once", () => {
  const scenes = new SceneManager();
  scenes.register("title", () => ({}));
  assert.throws(() => scenes.register("title", () => ({})), /title/);
});

test("the boot defaults to the title", () => {
  assert.deepEqual(readBootParameters(""), { sceneId: "title", parameters: {} });
});

test("?scene=<id> boots into that scene", () => {
  assert.deepEqual(readBootParameters("?scene=unknown"), { sceneId: "unknown", parameters: {} });
});

test("?stage=<stageId> boots into the stage scene with its stage id", () => {
  assert.deepEqual(readBootParameters("?stage=kerubiel"), { sceneId: "stage", parameters: { stageId: "kerubiel" } });
});
