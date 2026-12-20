const brickRows = [
  "4333333243333332",
  "4333333243333332",
  "4333333243333332",
  "4333333243333332",
  "2222222122222221",
  "4443444444434444",
  "3332433333324333",
  "3332433333324333",
  "3332433333324333",
  "3332433333324333",
  "3332433333324333",
  "3332433333324333",
  "2221222222212222",
];

const rail = "..78........78..";
const rung = "..788888888888..";
const rungShade = "..777777777778..";
const slat = ["aaaaaaaaaaaaaaaa", "acaaaaaaaaaaaaca", "eeeeeeeeeeeeeeee", "1111111111111111"];
const empty = "................";

/**
 * The test stage's tiles: plain stone, a mossy variant, a plank platform, a ladder, spikes, the pit
 * of light, the chamber gate's shutter and the moving platform, in one 15-colour palette.
 */
export const testTileset = {
  name: "test-tileset",
  palette: [
    "transparent", "#1c1830", "#4a4a6a", "#7c7ca0", "#b4b4d0", "#3a6a3a", "#6aa84a", "#8a5a30",
    "#c08a50", "#f0f0f0", "#c0c8d8", "#fff0a0", "#f8c840", "#e07020", "#707888",
  ],
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    solid: ["4444444344444443", "4333333243333332", "4333333243333332", ...brickRows],
    moss: ["6666666666666666", "6656666566666566", "5535655335565355", ...brickRows],
    "one-way": [
      "8888888888888888", "8778877887788778", "7777777777777777", "1111111111111111",
      ".1............1.", "..1..........1..", ...Array(10).fill(empty),
    ],
    ladder: [
      rail, rung, rungShade, rail, rail, rail, rail, rail, rail, rung, rungShade, rail, rail, rail, rail, rail,
    ],
    spikes: [
      ...Array(8).fill(empty),
      ".99..99..99..99.",
      ".a4..a4..a4..a4.",
      ".a4..a4..a4..a4.",
      "a443a443a443a443",
      "a443a443a443a443",
      "a443a443a443a443",
      "2222222222222222",
      "1111111111111111",
    ],
    pit: [
      "b9bbbb9bbbbb9bbb",
      "bbbcbbbbbcbbbbcb",
      "cbccccbcccccbccc",
      "cccccccccccccccc",
      "cdcccccdcccccdcc",
      "cccccccccccccccc",
      "ccccdcccccccdccc",
      "cccccccccccccccc",
      "cdcccccdcccccdcc",
      "cccccccccccccccc",
      "ccccdcccccccdccc",
      "cccccccccccccccc",
      "cdcccccdcccccdcc",
      "cccccccccccccccc",
      "ccccdcccccccdccc",
      "cccccccccccccccc",
    ],
    gate: [...slat, ...slat, ...slat, ...slat],
    platform: [
      "1111111111111111",
      "1cccccccccccccc1",
      "1c9cccccccccc9c1",
      "1dddddddddddddd1",
      "1dddddddddddddd1",
      "1111111111111111",
      "..1..........1..",
      "..1..........1..",
      ...Array(8).fill(empty),
    ],
  },
};
