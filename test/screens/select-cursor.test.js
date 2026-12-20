import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SELECT_SLOTS, ANGEL_IDS, GATES, DIRECTIONS, selectableSlots, startingSlot, moveCursor,
} from "../../src/screens/select-cursor.js";
import { createProgress } from "../../src/engine/progress.js";

const progressWith = (...cleared) => {
  const progress = createProgress(null);
  for (const id of cleared) progress.clearTrial(id);
  return progress;
};

/** Every slot the cursor can reach from where it starts, by any run of moves. */
const reachable = (progress) => {
  const seen = new Set([startingSlot(progress)]);
  const queue = [...seen];
  while (queue.length > 0) {
    const from = queue.shift();
    for (const direction of DIRECTIONS) {
      const to = moveCursor(from, direction, progress);
      if (!seen.has(to)) {
        seen.add(to);
        queue.push(to);
      }
    }
  }
  return seen;
};

test("W2.1 — Kerubiel top-left, Seraphiel top-right, Gabriel bottom-centre and the centre between them", () => {
  const at = Object.fromEntries(SELECT_SLOTS.map(({ id, column, row }) => [id, [column, row]]));
  assert.deepEqual(at, { kerubiel: [0, 0], seraphiel: [2, 0], gabriel: [1, 2], [GATES]: [1, 1] });
  assert.deepEqual(ANGEL_IDS, ["kerubiel", "seraphiel", "gabriel"]);
});

test("AC10.2 — with no trial cleared, the cursor visits only the three angels and the gates are shut", () => {
  const progress = progressWith();
  assert.deepEqual(selectableSlots(progress), ANGEL_IDS);
  assert.equal(startingSlot(progress), "kerubiel");
  assert.deepEqual([...reachable(progress)].sort(), [...ANGEL_IDS].sort(), "every angel, and nothing else");
});

test("AC10.2 — with one or two trials cleared the gates stay shut, and cleared angels are still chosen", () => {
  for (const cleared of [["kerubiel"], ["kerubiel", "seraphiel"], ["seraphiel", "gabriel"]]) {
    const progress = progressWith(...cleared);
    assert.equal(selectableSlots(progress).includes(GATES), false, cleared.join(","));
    assert.deepEqual([...reachable(progress)].sort(), [...ANGEL_IDS].sort(), cleared.join(","));
  }
});

test("BR10.2 — without the gates the cursor skips the centre", () => {
  const progress = progressWith();
  assert.equal(moveCursor("kerubiel", "right", progress), "seraphiel");
  assert.equal(moveCursor("kerubiel", "down", progress), "gabriel");
  assert.equal(moveCursor("seraphiel", "left", progress), "kerubiel");
  assert.equal(moveCursor("seraphiel", "down", progress), "gabriel");
  assert.equal(moveCursor("gabriel", "left", progress), "kerubiel");
  assert.equal(moveCursor("gabriel", "right", progress), "seraphiel");
  assert.equal(moveCursor("gabriel", "up", progress), "kerubiel");
});

test("BR10.2 — a move with nothing that way leaves the cursor where it is", () => {
  const progress = progressWith();
  assert.equal(moveCursor("kerubiel", "left", progress), "kerubiel");
  assert.equal(moveCursor("kerubiel", "up", progress), "kerubiel");
  assert.equal(moveCursor("seraphiel", "right", progress), "seraphiel");
  assert.equal(moveCursor("gabriel", "down", progress), "gabriel");
});

test("AC10.4 — with all three cleared the gates open, the cursor starts on them and reaches them from every angel", () => {
  const progress = progressWith(...ANGEL_IDS);
  assert.deepEqual(selectableSlots(progress), [...ANGEL_IDS, GATES]);
  assert.equal(startingSlot(progress), GATES);
  assert.deepEqual([...reachable(progress)].sort(), [...ANGEL_IDS, GATES].sort());
  assert.equal(moveCursor("kerubiel", "down", progress), GATES);
  assert.equal(moveCursor("seraphiel", "down", progress), GATES);
  assert.equal(moveCursor("gabriel", "up", progress), GATES);
  assert.equal(moveCursor(GATES, "left", progress), "kerubiel");
  assert.equal(moveCursor(GATES, "right", progress), "seraphiel");
  assert.equal(moveCursor(GATES, "down", progress), "gabriel");
  assert.equal(moveCursor("kerubiel", "right", progress), "seraphiel", "the top row still runs straight across");
});

test("AC10.6 — navigation is a pure function of progress: the same question always has the same answer", () => {
  for (const cleared of [[], ["gabriel"], ANGEL_IDS]) {
    const first = progressWith(...cleared);
    const second = progressWith(...cleared);
    for (const { id } of SELECT_SLOTS) {
      for (const direction of DIRECTIONS) {
        assert.equal(moveCursor(id, direction, first), moveCursor(id, direction, second), `${id} ${direction}`);
        assert.equal(moveCursor(id, direction, first), moveCursor(id, direction, first));
      }
    }
  }
});

test("BR10.2 — a cursor left on the gates before they open goes back to the first angel", () => {
  const progress = progressWith();
  for (const direction of DIRECTIONS) assert.equal(moveCursor(GATES, direction, progress), "kerubiel");
});
