/*
 * Elijah, drawn by hand facing right on a 24×32 frame. Every frame is put together from a head, a
 * body and a front arm, so all his poses share one face and one tunic.
 *
 * Palette: 1 outline, 2–3 skin, 4–5 hair, 6 eyes, 7 eye highlight, 8–9 tunic, a–b gold,
 * c–d mantle, e sash and boots, f glow.
 */

const WIDTH = 24;
const HEIGHT = 32;
const HEAD_X = 4;
const HEAD_Y = 5;
const BODY_Y = 19;

const crown = [
  "........11......",
  ".......1441.....",
  ".....111441111..",
  "...114444444441.",
  "..14544444444441",
  ".145544444444441",
  ".155444444444441",
];

const HEADS = {
  normal: [
    ...crown,
    ".154444424424421",
    ".154442211221121",
    ".154432267226721",
    ".154432266226621",
    ".155422266226621",
    "..1532222221221.",
    "....1112222111..",
  ],
  blink: [
    ...crown,
    ".154444424424421",
    ".154442222222221",
    ".154432222222221",
    ".154432211221121",
    ".155422222222221",
    "..1532222221121.",
    "....1112222111..",
  ],
  hurt: [
    ...crown,
    ".154444424424421",
    ".154442222222221",
    ".154432112211221",
    ".154432222222221",
    ".155422222222221",
    "..1532222211121.",
    "....1112222111..",
  ],
  landed: [
    "................",
    "........11......",
    ".....111441111..",
    ...crown.slice(3),
    ".154444424424421",
    ".154442211221121",
    ".154432267226721",
    ".154432266226621",
    ".155422266226621",
    "..1532222221221.",
    "....1112222111..",
  ],
  back: [
    ...crown,
    ".155444444444441",
    ".154444444444451",
    ".154444444444451",
    ".155444444444551",
    ".155544444445551",
    "..1555444445551.",
    "....1112222111..",
  ],
};

const UPPER = {
  stand: [
    ".......1dd1aaaa1........",
    "......1dcc18888a1.......",
    ".....1dccc8888891.......",
    "....1dcccc8888891.......",
    "....1dcccc8888891.......",
    "....1dcccceeeeee1.......",
    "....1dcccc88888b1.......",
    "...1ddcccc888889b1......",
    "...1ddccc1aaaaaaab1.....",
    "...1dd11................",
    "....11..................",
  ],
  run: [
    ".......1dd1aaaa1........",
    ".....11dcc18888a1.......",
    "...11ddccc8888891.......",
    ".11dcccccc8888891.......",
    "1dccc11ccc8888891.......",
    ".1d11..1cceeeeee1.......",
    "..1.....1c88888b1.......",
    ".........1888889b1......",
    ".........1aaaaaaab1.....",
  ],
  jump: [
    ".......1dd1aaaa1........",
    "......1dcc18888a1.......",
    ".....1dccc8888891.......",
    "....1dcccc8888891.......",
    "...1dccccc8888891.......",
    "...1dcccc1eeeeee1.......",
    "..1dccc1.188888b1.......",
    "..1dcc1..1888889b1......",
    "..1d1....1aaaaaaab1.....",
  ],
  climb: [
    "......1dcccccccd1.......",
    ".....1dcccccccccd1......",
    ".....1dcccccccccd1......",
    ".....1dcccccccccd1......",
    ".....1dcccccccccd1......",
    ".....1ddccccccccd1......",
    ".....1dddcccccddd1......",
    "......1ddddddddd1.......",
    ".......111111111........",
  ],
};

const BILLOW = [
  "11......",
  "1d1.....",
  "1dc1....",
  "1dcc1...",
  ".1dcc1..",
  ".1dccc1.",
];

const LEGS = {
  stand: [
    "..........1e1.1e1.......",
    "..........1e1.1e1.......",
    "..........1ee11ee1......",
    "..........1111.1111.....",
  ],
  stride: [
    "........1e1...1e1.......",
    ".......1e1.....1e1......",
    "......1ee1......1ee1....",
    "......111........1111...",
  ],
  passing: [
    "..........1e11e1........",
    "..........1e1ee1........",
    ".........1ee1111........",
    ".........1111...........",
  ],
  strideNarrow: [
    ".........1e1.1e1........",
    "........1e1...1e1.......",
    ".......1ee1....1ee1.....",
    ".......111.....1111.....",
  ],
  tucked: [
    "..........1e11e1........",
    "..........1ee1ee1.......",
    "...........111ee1.......",
    "..............11........",
  ],
  dangling: [
    "..........1e1.1e1.......",
    "..........1e1..1e1......",
    "..........1ee1..1ee1....",
    "..........111...1111....",
  ],
  crouched: [
    ".........1e1...1e1......",
    "........1ee1...1ee1.....",
    "........1111...1111.....",
  ],
  climbing: [
    "........1e1...1e1.......",
    "........1e1...1e1.......",
    "........111...1e1.......",
    "..............111.......",
  ],
};

const ARMS = {
  down: ["1881", "1891", "1aa1", "1221", ".11."],
  out: ["1111.11..", "888a1221.", "999a2221.", "1111121.."],
  up: ["1221", "1221", "1aa1", "1881", "1881", "1881"],
  reach: ["1221", "1aa1", "1881", "1881"],
  flung: ["...11", "..1221", ".1aa1", "1881", "181"],
};

/** Where a front arm is drawn, and the middle of its palm, for a body drawn `rise` pixels up. */
const ARM_AT = { down: [15, 21], out: [15, 20], flung: [16, 16] };
const PALM = { down: [16.5, 24.5], out: [21, 22] };

/** Pastes a part's opaque pixels over a frame at a column and row. */
function paste(frame, part, column, row) {
  part.forEach((line, y) => {
    const target = row + y;
    if (target < 0 || target >= HEIGHT) return;
    const cells = [...frame[target]];
    [...line].forEach((pixel, x) => {
      if (pixel !== "." && column + x >= 0 && column + x < WIDTH) cells[column + x] = pixel;
    });
    frame[target] = cells.join("");
  });
}

/** A frame from its parts, each `[part, column, row]`, later parts drawn over earlier ones. */
function compose(...parts) {
  const frame = Array(HEIGHT).fill(".".repeat(WIDTH));
  for (const [part, column, row] of parts) paste(frame, part, column, row);
  return frame;
}

const mirror = (frame) => frame.map((row) => [...row].reverse().join(""));

/** A side-on pose: legs, then the upper body, then the head and front arm, all `rise` pixels up. */
function pose({ upper, legs, head = "normal", arm = "down", rise = 0, sink = 0, extra = [] }) {
  const shift = sink - rise;
  return compose(
    ...extra.map(([part, column, row]) => [part, column, row + shift]),
    [UPPER[upper], 0, BODY_Y + shift],
    [LEGS[legs], 0, HEIGHT - LEGS[legs].length],
    [HEADS[head], HEAD_X, HEAD_Y + shift],
    [ARMS[arm], ARM_AT[arm][0], ARM_AT[arm][1] + shift],
  );
}

const climbing = compose(
  [UPPER.climb, 0, BODY_Y],
  [LEGS.climbing, 0, HEIGHT - 4],
  [HEADS.back, HEAD_X, HEAD_Y],
  [ARMS.up, 4, 13],
  [ARMS.reach, 16, 16],
);

const POSES = {
  idle: { upper: "stand", legs: "stand" },
  "run-1": { upper: "run", legs: "stride" },
  "run-2": { upper: "run", legs: "passing", rise: 1 },
  "run-3": { upper: "run", legs: "strideNarrow" },
  "run-4": { upper: "run", legs: "passing", rise: 1 },
  "jump-up": { upper: "jump", legs: "tucked" },
  fall: { upper: "stand", legs: "dangling", extra: [[BILLOW, 2, 13]] },
  climb: { upper: "stand", legs: "climbing" },
};

const frames = {
  "idle-1": pose(POSES.idle),
  "idle-2": pose({ ...POSES.idle, head: "blink" }),
  "run-1": pose(POSES["run-1"]),
  "run-2": pose(POSES["run-2"]),
  "run-3": pose(POSES["run-3"]),
  "run-4": pose(POSES["run-4"]),
  "jump-up": pose(POSES["jump-up"]),
  fall: pose(POSES.fall),
  land: pose({ upper: "stand", legs: "crouched", head: "landed", sink: 2 }),
  "climb-1": climbing,
  "climb-2": mirror(climbing),
  hurt: pose({ upper: "jump", legs: "dangling", head: "hurt", arm: "flung" }),
  "idle-fire": pose({ ...POSES.idle, arm: "out" }),
  "run-fire-1": pose({ ...POSES["run-1"], arm: "out" }),
  "run-fire-2": pose({ ...POSES["run-2"], arm: "out" }),
  "run-fire-3": pose({ ...POSES["run-3"], arm: "out" }),
  "run-fire-4": pose({ ...POSES["run-4"], arm: "out" }),
  "jump-up-fire": pose({ ...POSES["jump-up"], arm: "out" }),
  "fall-fire": pose({ ...POSES.fall, arm: "out" }),
  "climb-fire": pose({ ...POSES.climb, arm: "out" }),
};

const palmOf = (arm, shift = 0) => [PALM[arm][0], PALM[arm][1] + shift];

/**
 * Elijah's C3 sprite sheet: a short, big-headed young prophet with auburn hair, a white-and-gold
 * tunic, a crimson mantle and bare hands that glow when he charges and fires (NFR1, NFR5).
 *
 * `palms` names, per frame, the middle of the palm a bolt leaves and a charge glows from.
 */
export const elijahSheet = {
  name: "elijah",
  palette: [
    "transparent", "#2a1830", "#f6cca4", "#d8946c", "#b4502c", "#6c2818", "#3a6ad0", "#ffffff",
    "#f8f2e4", "#c4b49c", "#f2c440", "#b08020", "#c02c40", "#741a2c", "#7a4a2a", "#fff6a8",
  ],
  frameWidth: WIDTH,
  frameHeight: HEIGHT,
  frames,
  animations: {
    idle: { frames: [...Array(17).fill("idle-1"), "idle-2"], ticksPerFrame: 10, loop: true },
    run: { frames: ["run-1", "run-2", "run-3", "run-4"], ticksPerFrame: 6, loop: true },
    "jump-up": { frames: ["jump-up"], ticksPerFrame: 1, loop: false },
    fall: { frames: ["fall"], ticksPerFrame: 1, loop: false },
    land: { frames: ["land"], ticksPerFrame: 4, loop: false },
    climb: { frames: ["climb-1", "climb-2"], ticksPerFrame: 8, loop: true },
    hurt: { frames: ["hurt"], ticksPerFrame: 1, loop: false },
    "idle-fire": { frames: ["idle-fire"], ticksPerFrame: 1, loop: false },
    "run-fire": { frames: ["run-fire-1", "run-fire-2", "run-fire-3", "run-fire-4"], ticksPerFrame: 6, loop: true },
    "jump-up-fire": { frames: ["jump-up-fire"], ticksPerFrame: 1, loop: false },
    "fall-fire": { frames: ["fall-fire"], ticksPerFrame: 1, loop: false },
    "climb-fire": { frames: ["climb-fire"], ticksPerFrame: 1, loop: false },
  },
  palms: {
    "idle-1": palmOf("down"),
    "idle-2": palmOf("down"),
    "run-1": palmOf("down"),
    "run-2": palmOf("down", -1),
    "run-3": palmOf("down"),
    "run-4": palmOf("down", -1),
    "jump-up": palmOf("down"),
    fall: palmOf("down"),
    land: palmOf("down", 2),
    "climb-1": [17.5, 17.5],
    "climb-2": [6.5, 14.5],
    hurt: [18.5, 17.5],
    "idle-fire": palmOf("out"),
    "run-fire-1": palmOf("out"),
    "run-fire-2": palmOf("out", -1),
    "run-fire-3": palmOf("out"),
    "run-fire-4": palmOf("out", -1),
    "jump-up-fire": palmOf("out"),
    "fall-fire": palmOf("out"),
    "climb-fire": palmOf("out"),
  },
};

/** The frame an animation shows `ticks` after it started: its last, once one that does not loop ends. */
export function animationFrame(animation, ticks) {
  const index = Math.floor(ticks / animation.ticksPerFrame);
  const { frames: names } = animation;
  return animation.loop ? names[index % names.length] : names[Math.min(index, names.length - 1)];
}

/** The palette slots a power recolours: 8–9 the tunic, c–d the mantle. */
export const TUNIC_SLOTS = Object.freeze([8, 9]);
export const MANTLE_SLOTS = Object.freeze([12, 13]);

/**
 * What Elijah wears with each power equipped (BR5.2), as tunic and mantle colours, each a light and a
 * shade: Whirlwind sky blue and silver, Living Coal ember orange and dark red, Trumpet Call gold and
 * royal purple.
 */
export const POWER_COLOURS = Object.freeze({
  whirlwind: { tunic: ["#78c8f8", "#3c88c8"], mantle: ["#d0d8e4", "#8890a4"] },
  "living-coal": { tunic: ["#f89038", "#c05818"], mantle: ["#8c1c1c", "#4c0c10"] },
  "trumpet-call": { tunic: ["#f8d850", "#c89820"], mantle: ["#6a30b0", "#3c1870"] },
});

const powerPalettes = Object.fromEntries(Object.entries(POWER_COLOURS).map(([weaponId, { tunic, mantle }]) => {
  const palette = [...elijahSheet.palette];
  TUNIC_SLOTS.forEach((slot, shade) => { palette[slot] = tunic[shade]; });
  MANTLE_SLOTS.forEach((slot, shade) => { palette[slot] = mantle[shade]; });
  return [weaponId, Object.freeze(palette)];
}));

/** The palette he is drawn in with `weaponId` equipped: his own white, gold and crimson for the Light Bolt. */
export function paletteFor(weaponId) {
  return powerPalettes[weaponId] ?? elijahSheet.palette;
}
