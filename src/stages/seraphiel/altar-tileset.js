const stoneRows = [
  "9222222192222221",
  "2222222122222221",
  "2222222122222221",
  "2222222122222221",
  "1111111111111111",
  "2221922222219222",
  "2221222222212222",
  "2221222222212222",
  "2221222222212222",
  "2221222222212222",
  "1111111111111111",
  "9222222192222221",
  "2222222122222221",
  "2222222122222221",
  "2222222122222221",
  "1111111111111111",
];

const columnRow = "a8d7ff77777dd88a";
const pillarRow = ".a29993c39992a..";
const empty = "................";

/** A row of `count` copies of `row`. */
const repeat = (row, count) => Array(count).fill(row);

/**
 * The Burning Altar's tiles: dark crimson altar stone, carved gold columns, a gold ledge, the
 * molten light's surface and depths, the chamber gate, the floor and ceiling nozzles fire jets
 * burst from, and a dim column standing behind the play as scenery, in one 15-colour palette.
 */
export const altarTileset = {
  name: "altar-tileset",
  palette: [
    "transparent", "#1c0c14", "#401824", "#8c1c24", "#e85020", "#f8a030", "#fff0a0", "#d8a838",
    "#8a6420", "#5c1c28", "#2c0c10", "#ffffff", "#a83038", "#b07828", "#c03020", "#f0d070",
  ],
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    solid: stoneRows,
    column: [
      "a888888888888888",
      "affffffffffffff8",
      "a77777777777777a",
      "a88888888888888a",
      ...repeat(columnRow, 4),
      "a8d7f87ff78f7d8a",
      "a8d7f8f77f8f7d8a",
      "a8d7f87ff78f7d8a",
      ...repeat(columnRow, 3),
      "a88888888888888a",
      "aaaaaaaaaaaaaaaa",
    ],
    "one-way": [
      "ffffffffffffffff",
      "7777777777777777",
      "d7d7d7d7d7d7d7d7",
      "8888888888888888",
      "aa8aaaaaaaaaa8aa",
      ".a8a........a8a.",
      "..aa........aa..",
      ...repeat(empty, 9),
    ],
    pit: [
      "6666566666656666",
      "5665556665555665",
      "5555455555545555",
      "5455545545554554",
      "4544454444445444",
      "4444e44444e44444",
      "e444444e44444e44",
      "4444444444444444",
      "44e44444e4444444",
      "4444444444444e44",
      "e4444e4444444444",
      "4444444444e44444",
      "444e444444444444",
      "4444444e4444e444",
      "e444444444444444",
      "4444e44444e44444",
    ],
    molten: [
      "4444444444444444",
      "44e44444e4444444",
      "4444444444444e44",
      "e4444e4444444444",
      "4444444444e44444",
      "444e444444444444",
      "4444444e4444e444",
      "e444444444444444",
      "4444e44444e44444",
      "4444444444444444",
      "44e44444e4444444",
      "4444444444444e44",
      "e4444e4444444444",
      "4444444444e44444",
      "444e444444444444",
      "4444444e4444e444",
    ],
    gate: [
      "a777777777777778", "a7ffffffffffff78", "a3c3c3c3c3c3c378", "aaaaaaaaaaaaaaaa",
      "a777777777777778", "a7ffffffffffff78", "a3c3c3c3c3c3c378", "aaaaaaaaaaaaaaaa",
      "a777777777777778", "a7ffffffffffff78", "a3c3c3c3c3c3c378", "aaaaaaaaaaaaaaaa",
      "a777777777777778", "a7ffffffffffff78", "a3c3c3c3c3c3c378", "aaaaaaaaaaaaaaaa",
    ],
    "nozzle-up": [
      "a7f7a111111a7f7a",
      "a787a3e44e3a787a",
      "a787a3e44e3a787a",
      "a888aaaaaaaa888a",
      ...stoneRows.slice(4),
    ],
    "nozzle-down": [
      ...stoneRows.slice(0, 12),
      "a888aaaaaaaa888a",
      "a787a3e44e3a787a",
      "a787a3e44e3a787a",
      "a7f7a111111a7f7a",
    ],
    pillar: [
      ".a8d7fffff7d8a..",
      ".a88888888888a..",
      ...repeat(pillarRow, 12),
      ".a88888888888a..",
      ".a8d7fffff7d8a..",
    ],
  },
};
