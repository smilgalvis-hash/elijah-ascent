import { test } from "node:test";
import assert from "node:assert/strict";
import { createProgress, PROGRESS_STORAGE_KEY } from "../../src/engine/progress.js";

const memoryStorage = (initial = {}) => {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
  };
};

test("fresh progress has no trial cleared and only the Light Bolt", () => {
  const progress = createProgress(memoryStorage());
  assert.equal(progress.isCleared("kerubiel"), false);
  assert.equal(progress.allTrialsCleared(), false);
  assert.equal(progress.ownsPower("light-bolt"), true);
  assert.equal(progress.ownsPower("whirlwind"), false);
});

test("clearing all three trials opens the way", () => {
  const progress = createProgress(memoryStorage());
  progress.clearTrial("kerubiel");
  progress.clearTrial("seraphiel");
  assert.equal(progress.isCleared("kerubiel"), true);
  assert.equal(progress.allTrialsCleared(), false);
  progress.clearTrial("gabriel");
  assert.equal(progress.allTrialsCleared(), true);
});

test("a granted power is owned", () => {
  const progress = createProgress(memoryStorage());
  progress.grantPower("living-coal");
  assert.equal(progress.ownsPower("living-coal"), true);
  assert.equal(progress.ownsPower("trumpet-call"), false);
});

test("progress survives a reload in the same tab", () => {
  const storage = memoryStorage();
  const before = createProgress(storage);
  before.clearTrial("seraphiel");
  before.grantPower("living-coal");
  const after = createProgress(storage);
  assert.equal(after.isCleared("seraphiel"), true);
  assert.equal(after.ownsPower("living-coal"), true);
});

test("a corrupt stored value falls back to fresh progress", () => {
  for (const corrupt of ["{not json", "42", "null", '{"cleared":"kerubiel","powers":[]}', '{"cleared":[1],"powers":[]}']) {
    const progress = createProgress(memoryStorage({ [PROGRESS_STORAGE_KEY]: corrupt }));
    assert.equal(progress.isCleared("kerubiel"), false, corrupt);
    assert.equal(progress.ownsPower("light-bolt"), true, corrupt);
  }
});

test("progress works in memory when no storage is available", () => {
  const progress = createProgress(null);
  progress.clearTrial("gabriel");
  assert.equal(progress.isCleared("gabriel"), true);
});

test("a storage that refuses to write keeps progress in memory", () => {
  const progress = createProgress({ getItem: () => null, setItem: () => { throw new Error("quota"); } });
  progress.grantPower("whirlwind");
  assert.equal(progress.ownsPower("whirlwind"), true);
});
