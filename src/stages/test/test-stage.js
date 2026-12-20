import { testSong } from "../../audio/songs/test-song.js";
import { MovingPlatform } from "../../world/platform.js";
import { TILE_SIZE } from "../../world/tile-map.js";
import { testTileset } from "./test-tileset.js";
import { PushZone, LaunchPad, Walker } from "./test-entities.js";
import { TrainingDummy } from "./training-dummy.js";
import { testielDefinition } from "./testiel.js";

const SKY = [["#182850", 0], ["#203464", 40], ["#2a4478", 80], ["#36588e", 116], ["#4a70a6", 148]];
const HILLS = [
  { colour: "#24385e", base: 150, height: 22, wavelength: 40, parallax: 0.25 },
  { colour: "#1a2a48", base: 176, height: 18, wavelength: 26, parallax: 0.5 },
];

/** The test stage's sky: night-blue bands with two layers of rolling hills sliding at their own pace. */
export const testBackdrop = {
  draw(screen, camera) {
    SKY.forEach(([colour, top], band) => {
      const bottom = SKY[band + 1]?.[1] ?? 224;
      screen.fillRectangle(0, top, 256, bottom - top, colour);
    });
    for (const hill of HILLS) {
      const shiftX = camera.travelX * hill.parallax;
      const shiftY = -camera.travelY * hill.parallax * 0.25;
      for (let x = 0; x < 256; x += 2) {
        const top = Math.round(hill.base + shiftY - hill.height * (0.5 + 0.5 * Math.sin((x + shiftX) / hill.wavelength)));
        screen.fillRectangle(x, top, 2, 224 - top, hill.colour);
      }
    }
  },
};

/**
 * The stage every later unit is tried on: five rooms that between them use every tile behaviour, a
 * moving platform, a push zone, a launch pad, a climb up that can be fallen back down, a
 * checkpoint, the chamber gate into Testiel's chamber, and a training dummy to try each weapon on.
 */
export const testStage = {
  id: "test",
  title: "Test Stage",
  tileset: testTileset,
  palette: testTileset.palette,
  song: testSong,
  backdrop: testBackdrop,
  tileTypes: { "%": { behaviour: "solid", frame: "moss" } },
  rooms: [
    {
      // 0 — two screens wide: a one-way ledge, a spike pit, the training dummy, and a platform over
      // the pit of light.
      widthInScreens: 2,
      exits: { right: 1 },
      tiles: [
        "#...............................",
        "#...............................",
        "#...............................",
        "#...............................",
        "#...............................",
        "#...............................",
        "#...............................",
        "#...............................",
        "#...............................",
        "#...............................",
        "#.====..........................",
        "#...............................",
        "######...######~~~~~~~~~~~%%%%%%",
        "######^^^######~~~~~~~~~~~%%%%%%",
      ],
    },
    {
      // 1 — the launch pad under a low ceiling, a wall it lifts the player over, the push zone
      // driving him against a block, and the ladder up.
      exits: { left: 0, up: 2 },
      tiles: [
        "#############H##",
        "#............H.#",
        "#............H.#",
        "#####........H.#",
        ".............H.#",
        ".............H.#",
        ".............H.#",
        ".....#.......H.#",
        ".....#.......H.#",
        ".....#.......H.#",
        ".....#.......H.#",
        ".....#.....#.H.#",
        "################",
        "################",
      ],
    },
    {
      // 2 — the top of the ladder, which drops back down to room 1, and a crawler.
      exits: { down: 1, right: 3 },
      tiles: [
        "################",
        "#...............",
        "#...............",
        "#...............",
        "#...............",
        "#...............",
        "#...............",
        "#...............",
        "#...............",
        "#...............",
        "%%%%%%%%%%%%%H%%",
        "#############H##",
        "#############H##",
        "#############H##",
      ],
    },
    {
      // 3 — the checkpoint, a gap with no floor beneath it, and the chamber gate.
      exits: { left: 2, right: 4 },
      tiles: [
        "################",
        "...............#",
        "...............#",
        "...............#",
        "...............#",
        "...............#",
        "...............#",
        "...............G",
        "...............G",
        "...............G",
        "######..########",
        "######..########",
        "######..########",
        "######..########",
      ],
    },
    {
      // 4 — Testiel's chamber, its gate shut behind the player.
      exits: {},
      tiles: [
        "################",
        "#..............#",
        "#..............#",
        "#..............#",
        "#..............#",
        "#..............#",
        "#..............#",
        "G..............#",
        "G..............#",
        "G..............#",
        "################",
        "################",
        "################",
        "################",
      ],
    },
  ],
  start: { room: 0, x: 2, y: 11 },
  checkpoint: { room: 3, x: 2, y: 9 },
  spawns: [
    { room: 0, x: 14, y: 11, type: "platform", toX: 24 },
    { room: 0, x: 12, y: 11, type: "training-dummy" },
    { room: 1, x: 3, y: 11, type: "launch-pad" },
    { room: 1, x: 6, y: 8, type: "push-zone", width: 5, height: 4 },
    { room: 2, x: 7, y: 9, type: "walker" },
  ],
  enemyTypes: {
    platform: ({ x, y, spawn }) => new MovingPlatform({ x, y, toX: spawn.toX * TILE_SIZE, tileset: testTileset }),
    "launch-pad": ({ x, y }) => new LaunchPad({ x, y }),
    "push-zone": ({ x, y, spawn }) => new PushZone({
      x, y, width: spawn.width * TILE_SIZE, height: spawn.height * TILE_SIZE,
    }),
    walker: ({ x, y }) => new Walker({ x, y }),
    "training-dummy": ({ x, y }) => new TrainingDummy({ x, y }),
  },
  angel: testielDefinition,
};
