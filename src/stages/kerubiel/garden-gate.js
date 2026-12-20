import { theGardenGate } from "../../audio/songs/the-garden-gate.js";
import { TILE_SIZE } from "../../world/tile-map.js";
import { gardenTileset } from "./garden-tileset.js";
import { gardenBackdrop } from "./garden-backdrop.js";
import { GustZone } from "./gust-zone.js";
import { WheelPlatform, GreatWheel } from "./wheel-platform.js";
import { Wheeling } from "./wheeling.js";
import { Thornsprite } from "./thornsprite.js";
import { BellowsBloom } from "./bellows-bloom.js";
import { kerubielDefinition } from "./kerubiel.js";

const HALF_TILE = TILE_SIZE / 2;

/** A gust over a block of tiles, blowing `direction`. */
const gust = (room, x, y, width, height, direction) => ({ room, x, y, type: "gust", width, height, direction });

/** A great wheel turning about the centre of tile `x`, `y`, its `cars` evenly spaced round its rim. */
const greatWheel = (room, x, y, radius, cars) => [
  { room, x, y, type: "great-wheel", radius, cars },
  ...Array.from({ length: cars }, (_, car) => ({ room, x, y, type: "wheel-car", radius, phase: car / cars })),
];

/**
 * The Garden Gate, Kerubiel's trial of wind and footing (FR6): twelve rooms climbing through golden
 * terraces, a hedge, great turning wheels over the pit of light and a windswept hedge climb to the
 * gate, then Kerubiel's chamber. Each hazard and enemy is first met where a fall is safe.
 *
 * Rooms are named 1 to 12 in play and indexed from 0 here; the chamber is index 12.
 */
export const gardenGate = {
  id: "kerubiel",
  title: "The Garden Gate",
  angelId: "kerubiel",
  tileset: gardenTileset,
  palette: gardenTileset.palette,
  song: theGardenGate,
  backdrop: gardenBackdrop,
  tileTypes: {
    "%": { behaviour: "solid", frame: "terrace" },
    h: { behaviour: "solid", frame: "hedge" },
    t: { behaviour: "empty", frame: "trunk" },
    o: { behaviour: "empty", frame: "crown" },
    l: { behaviour: "empty", frame: "leaves" },
  },
  rooms: [
    {
      // 1 — the first terrace: a headwind over level ground, then a step up.
      exits: { right: 1 },
      tiles: [
        "#...............",
        "#...............",
        "#...............",
        "#...............",
        "#...............",
        "#.oooo..........",
        "#.llll..........",
        "#...t...........",
        "#...t...........",
        "#...t......%%%%%",
        "#...t......#####",
        "%%%%%%%%%%%#####",
        "################",
        "################",
      ],
    },
    {
      // 2 — down to a lawn with one thorn hedge to hop, then a tailwind to the next step.
      exits: { left: 0, right: 2 },
      tiles: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "..........oooo..",
        "..........llll..",
        "...........t....",
        "%%%%%......t....",
        "#####......t.%%%",
        "#####%%%^%%%%###",
        "################",
        "################",
      ],
    },
    {
      // 3 — a wheeling rolls along the lawn under a headwind, below the terrace above.
      exits: { left: 1, right: 3 },
      tiles: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        ".oooo...........",
        ".llll...........",
        "..t........%%%%%",
        "..t........#####",
        "%%%%%%%%%%%#####",
        "################",
        "################",
        "################",
      ],
    },
    {
      // 4 — a trellis up through the hedge, a thornsprite in the hedge beyond it.
      exits: { left: 2, up: 4 },
      tiles: [
        "hhhhhhhhhhHhhhhh",
        "hhhhhhhhh.H.hhhh",
        "hhhhhhhh..H..hhh",
        "hhhhhhh...H...hh",
        "..........H....h",
        "..........H....h",
        "..........H....h",
        "..........H....h",
        "%%%%%%%%%%%%%%%h",
        "###############h",
        "################",
        "################",
        "################",
        "################",
      ],
    },
    {
      // 5 — the checkpoint, under the first great wheel, over level ground: ride it up to the ledge.
      exits: { down: 3, right: 5 },
      tiles: [
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "h...........%%%%",
        "h...........####",
        "h...........####",
        "h...........####",
        "%%%%%%%%%%H%####",
        "##########H#####",
        "##########H#####",
        "##########H#####",
      ],
    },
    {
      // 6 — a great wheel over the pit of light, a headwind over the far ledge.
      exits: { left: 4, right: 6 },
      tiles: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "%%%...........%%",
        "###...........##",
        "###...........##",
        "###...........##",
        "###...........##",
        "###...........##",
        "###~~~~~~~~~~~##",
        "###~~~~~~~~~~~##",
      ],
    },
    {
      // 7 — a greater wheel over the pit, a headwind across the top of its turn.
      exits: { left: 5, right: 7 },
      tiles: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "..............%%",
        "%%%...........##",
        "###...........##",
        "###...........##",
        "###...........##",
        "###...........##",
        "###...........##",
        "###~~~~~~~~~~~##",
        "###~~~~~~~~~~~##",
      ],
    },
    {
      // 8 — a wheel to a hedge-top pillar with a wheeling on it, then a leap into the wind.
      exits: { left: 6, right: 8 },
      tiles: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "%...............",
        "#...............",
        "#.........hhh...",
        "#.........hhh...",
        "#.........hhh..%",
        "#.........hhh..#",
        "#.........hhh..#",
        "#~~~~~~~~~hhh~~#",
        "#~~~~~~~~~hhh~~#",
      ],
    },
    {
      // 9 — the hedge climb: ledges up through a wind blowing down, to a trellis out of the top.
      exits: { left: 7, up: 9 },
      tiles: [
        "hhhhhhhhhhHhhhhh",
        "h.........H....h",
        "h.........H....h",
        "h.......====...h",
        "h..............h",
        "h..======......h",
        "...............h",
        "......====.....h",
        "...............h",
        "%%%%%%%%%%%%%%%h",
        "###############h",
        "################",
        "################",
        "################",
      ],
    },
    {
      // 10 — the gauntlet begins on level ground: a thornsprite, a wheeling and a bellows-bloom.
      exits: { down: 8, right: 10 },
      tiles: [
        "hhhhhhhhhhhhhhhh",
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "h...............",
        "%%%%%%%%%%H%%%%%",
        "##########H#####",
        "##########H#####",
        "##########H#####",
      ],
    },
    {
      // 11 — the gauntlet over the pit: a bloom breathing beyond a gap, a thornsprite on a hedge.
      exits: { left: 9, right: 11 },
      tiles: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        ".............hh.",
        ".............hh.",
        "%%%..%%%%%%%%hh%",
        "###~~###########",
        "###~~###########",
        "###~~###########",
      ],
    },
    {
      // 12 — the chamber gate in the garden wall.
      exits: { left: 10, right: 12 },
      tiles: [
        "...............h",
        "...............h",
        "...............h",
        "...............h",
        "...oooo........h",
        "...llll........h",
        ".....t.........h",
        ".....t.........G",
        ".....t.........G",
        ".....t.........G",
        "%%%%%%%%%%%%%%%%",
        "################",
        "################",
        "################",
      ],
    },
    {
      // The chamber, its gate shut behind Elijah.
      exits: {},
      tiles: [
        "hhhhhhhhhhhhhhhh",
        "h..............h",
        "h..............h",
        "h..............h",
        "h..............h",
        "h..............h",
        "h..............h",
        "G..............h",
        "G..............h",
        "G..............h",
        "%%%%%%%%%%%%%%%%",
        "################",
        "################",
        "################",
      ],
    },
  ],
  start: { room: 0, x: 2, y: 10 },
  checkpoint: { room: 4, x: 2, y: 9 },
  spawns: [
    gust(0, 6, 8, 5, 3, "left"),
    gust(1, 9, 8, 4, 3, "right"),
    { room: 2, x: 7, y: 9, type: "wheeling" },
    gust(2, 4, 7, 6, 3, "left"),
    { room: 3, x: 14, y: 7, type: "thornsprite" },
    ...greatWheel(4, 6, 5, 2.5, 4),
    ...greatWheel(5, 8, 6, 3, 4),
    gust(5, 12, 3, 2, 4, "left"),
    ...greatWheel(6, 8, 7, 3.5, 4),
    gust(6, 9, 1, 4, 4, "left"),
    ...greatWheel(7, 5, 7, 2.5, 3),
    { room: 7, x: 11, y: 6, type: "wheeling" },
    gust(7, 13, 5, 2, 4, "left"),
    gust(8, 2, 4, 11, 5, "down"),
    { room: 9, x: 1, y: 9, type: "thornsprite" },
    { room: 9, x: 6, y: 9, type: "wheeling" },
    { room: 9, x: 13, y: 8, type: "bellows-bloom" },
    { room: 10, x: 8, y: 8, type: "bellows-bloom" },
    { room: 10, x: 11, y: 9, type: "wheeling" },
    { room: 10, x: 14, y: 7, type: "thornsprite" },
    { room: 11, x: 8, y: 9, type: "wheeling" },
  ],
  enemyTypes: {
    gust: ({ x, y, spawn }) => new GustZone({
      x, y, width: spawn.width * TILE_SIZE, height: spawn.height * TILE_SIZE, direction: spawn.direction,
    }),
    "great-wheel": ({ x, y, spawn }) => new GreatWheel({
      hubX: x + HALF_TILE, hubY: y + HALF_TILE, radius: spawn.radius * TILE_SIZE, cars: spawn.cars,
    }),
    "wheel-car": ({ x, y, spawn }) => new WheelPlatform({
      hubX: x + HALF_TILE, hubY: y + HALF_TILE, radius: spawn.radius * TILE_SIZE, phase: spawn.phase, tileset: gardenTileset,
    }),
    wheeling: ({ x, y }) => new Wheeling({ x, y }),
    thornsprite: ({ x, y }) => new Thornsprite({ x, y }),
    "bellows-bloom": ({ x, y }) => new BellowsBloom({ x, y }),
  },
  angel: kerubielDefinition,
};
