import { theHeraldsTower } from "../../audio/songs/the-heralds-tower.js";
import { TILE_SIZE } from "../../world/tile-map.js";
import { towerTileset, towerTileTypes } from "./tower-tileset.js";
import { towerBackdrop } from "./tower-backdrop.js";
import { CloudPlatform } from "./cloud-platform.js";
import { GreatBell } from "./bell-ring.js";
import { TrumpetSpring } from "./trumpet-spring.js";
import { BellToller } from "./bell-toller.js";
import { ScrollBearer } from "./scroll-bearer.js";
import { LyreSentry } from "./lyre-sentry.js";
import { gabrielDefinition } from "./gabriel.js";

/**
 * Gabriel's trial (FR6): a white and gold tower climbed through the clouds, from the bells at its
 * foot to the chamber gate under the stars. Rooms are counted from 1 as the player meets them, so
 * room N is `rooms[N - 1]`; the thirteenth is Gabriel's chamber.
 *
 * Each hazard is first met where a mistake costs nothing: the bells over solid floor before the pit
 * of light begins, the first cloud and the first scroll-bearer over a floor, the first trumpet spring
 * on the floor of its shaft.
 */
export const heraldsTower = {
  id: "gabriel",
  title: "The Herald's Tower",
  angelId: "gabriel",
  tileset: towerTileset,
  palette: towerTileset.palette,
  song: theHeraldsTower,
  backdrop: towerBackdrop,
  tileTypes: towerTileTypes,
  rooms: [
    {
      // 1 — the tower's foot: two great bells hung over solid floor, and a bell-toller by the door.
      widthInScreens: 2,
      exits: { right: 1 },
      tiles: [
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "......%%%%%..........%%%%%......",
        "......p...p..........p...p......",
        "......p...p..........p...p......",
        "......p...p..........p...p......",
        "......p...p..........p...p......",
        "......p...p..........p...p......",
        "################################",
        "################################",
      ],
    },
    {
      // 2 — inside the tower: the pit of light begins, two gaps to jump, then the ladder up.
      exits: { left: 0, up: 2 },
      tiles: [
        "#############H##",
        "#wwwwbwwwwwwwHw#",
        "#wwwwwwwwbwwwHw#",
        "#wwwwwwwwwwwwHw#",
        "#wwwPwwwwwwPwHw#",
        "#wwwPwwwwwwPwHw#",
        "#wwwPwwwwwwPwHw#",
        "%%wwPwwwwwwPwHw#",
        "wwwwPwwwwwwPwHw#",
        "wwwwPwwwwwwPwHw#",
        "wwwwPwwwwwwPwHw#",
        "wwwwPwwwwwwPwHw#",
        "####~~~###~~####",
        "####~~~###~~####",
      ],
    },
    {
      // 3 — the climb begins: a drifting cloud over the floor carries Elijah to the next ladder.
      exits: { down: 1, up: 3 },
      tiles: [
        "##H#############",
        "#wHwwwwwwwwwwww#",
        "#wHwww..wwwwwww#",
        "#wHwww..wwwbwww#",
        "#wHwwwwwwwwwwww#",
        "#wHwwwwwwwwwwww#",
        "#wHwwwwwwwwwwww#",
        "#===wwwwwwwwwww#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwwwww==H=#",
        "#wwwwPwwwwwwwHw#",
        "#wwwwPwwwwwwwHw#",
        "#############H##",
        "#############H##",
      ],
    },
    {
      // 4 — a cloud rising and sinking like a lift, a step, and a scroll-bearer over the floor.
      exits: { down: 2, up: 4 },
      tiles: [
        "############H###",
        "#wwwwwwwwwwwHww#",
        "#wwww..wwwwwHww#",
        "#wwww..wwwwwHww#",
        "#wwwwwwwwww=H=w#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwww==wwww#",
        "#wwwwwwwwwwwwww#",
        "#wwbwwwwwwwwbww#",
        "#wwwwwwwwwwwwww#",
        "#=H==wwwwwwwwww#",
        "#wHwwwwwwwwwwww#",
        "##H#############",
        "##H#############",
      ],
    },
    {
      // 5 — the belfry and its checkpoint, a great bell hung over the floor.
      exits: { down: 3, right: 5 },
      tiles: [
        "################",
        "#wwwwwwwwwwwwww#",
        "#wwwwbwwwwbwwww#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwwwwwwwww#",
        "#wwww%%%%%wwwww#",
        "#wwwwPwwwPwwwww#",
        "#wwwwPwwwPwwwww#",
        "#wwwwPwwwPwwwwww",
        "#wwwwPwwwPwwwwww",
        "#wwwwPwwwPwwwwww",
        "#wwwwPwwwPwwwwww",
        "############H###",
        "############H###",
      ],
    },
    {
      // 6 — the shaft: a trumpet spring on its floor throws Elijah up onto the ledge and its ladder.
      exits: { left: 4, up: 6 },
      tiles: [
        "######H#########",
        "#wwwwwHwwwwwwww#",
        "#wwbwwHwwwwwbww#",
        "#wwwwwHwwwwwwww#",
        "#wwwwwHwwwwwwww#",
        "#wwwwwHwwwwwwww#",
        "#wwwwwHwwwwwwww#",
        "#wwwwwHwwwwwwww#",
        "#wwww=========w#",
        "wwwwwwwwwwwwwww#",
        "wwwwwwwwwwwwwww#",
        "wwwwwwwwwwwwwww#",
        "################",
        "################",
      ],
    },
    {
      // 7 — two springs in turn up to the high ledge, its lyre-sentry, and the door to the sky.
      exits: { down: 5, right: 7 },
      tiles: [
        "################",
        "#wwwwwwwwwwwwwww",
        "#wwbwwwwwwwwwwww",
        "#wwwwwwwww======",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwww====www#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwwwwwwwww#",
        "######H#########",
        "######H#########",
      ],
    },
    {
      // 8 — the open sky: drifting clouds and two marble islands, down to the far door; a fall is death.
      widthInScreens: 2,
      exits: { left: 6, right: 8 },
      tiles: [
        "................................",
        "................................",
        "................................",
        "####............................",
        "................................",
        "................................",
        ".............%%%................",
        "................................",
        "................................",
        "................................",
        "......................%%%.......",
        "................................",
        "...........................#####",
        "...........................#####",
      ],
    },
    {
      // 9 — a shaft of ledges, a great bell on each wall.
      exits: { left: 7, up: 9 },
      tiles: [
        "#####H##########",
        "#wwwwHwwwwwwwww#",
        "#wwwwHwwwwwwwww#",
        "#wwwwHwwwwwwwww#",
        "#%w=====wwwwwww#",
        "#wwwwwwwwwwwwww#",
        "#wwwwwwwww====w#",
        "#wwwwwwwwwwwwww#",
        "#ww=====wwwwww%#",
        "wwwwwwwwwwwwwww#",
        "wwwwwwwwww====w#",
        "wwwwwwwwwwwwwww#",
        "################",
        "################",
      ],
    },
    {
      // 10 — the same climb mirrored, the bells changing sides.
      exits: { down: 8, up: 10 },
      tiles: [
        "##########H#####",
        "#wwwwwwwwwHwwww#",
        "#wwwwwwwwwHwwww#",
        "#wwwwwwwwwHwww%#",
        "#wwwwwwww====ww#",
        "#wwwwwwwwwwwwww#",
        "#w=====wwwwwwww#",
        "#%wwwwwwwwwwwww#",
        "#wwwwwwww====ww#",
        "#wwwwwwwwwwwwww#",
        "#w=====wwwwwwww#",
        "#wwwwwwwwwwwwww#",
        "#####H##########",
        "#####H##########",
      ],
    },
    {
      // 11 — the summit stairs, kept by a bell-toller, a scroll-bearer and a lyre-sentry.
      widthInScreens: 2,
      exits: { down: 9, right: 11 },
      tiles: [
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "................................",
        "........................p...p...",
        "......................%%%%%%%%%%",
        "...................%%%##########",
        "................%%%#############",
        ".............%%%################",
        "##########H#####################",
        "##########H#####################",
      ],
    },
    {
      // 12 — under the stars: a short stair down to the chamber gate.
      exits: { left: 10, right: 12 },
      tiles: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "...........p...%",
        "...........p...%",
        "%%%%.......p...%",
        "####%%.....p...G",
        "######%%...p...G",
        "########%%.p...G",
        "################",
        "################",
      ],
    },
    {
      // 13 — Gabriel's chamber, open to the night sky, its gate shut behind Elijah.
      exits: {},
      tiles: [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "%..p........p..%",
        "%..p........p..%",
        "%..p........p..%",
        "G..p........p..%",
        "G..p........p..%",
        "G..p........p..%",
        "%%%%%%%%%%%%%%%%",
        "################",
      ],
    },
  ],
  start: { room: 0, x: 2, y: 11 },
  checkpoint: { room: 4, x: 2, y: 11 },
  spawns: [
    { room: 0, x: 8, y: 7, type: "bell" },
    { room: 0, x: 23, y: 7, type: "bell", phase: 75 },
    { room: 0, x: 28, y: 11, type: "bell-toller" },
    { room: 2, x: 4, y: 8, type: "cloud", toX: 8 },
    { room: 3, x: 5, y: 10, type: "cloud", toY: 5 },
    { room: 3, x: 12, y: 7, type: "scroll-bearer" },
    { room: 4, x: 7, y: 6, type: "bell" },
    { room: 5, x: 10, y: 11, type: "spring" },
    { room: 6, x: 8, y: 11, type: "spring" },
    { room: 6, x: 9, y: 6, type: "spring" },
    { room: 6, x: 14, y: 2, type: "lyre-sentry" },
    { room: 7, x: 5, y: 4, type: "cloud", toX: 9 },
    { room: 7, x: 17, y: 6, type: "cloud", toY: 10 },
    { room: 7, x: 20, y: 1, type: "scroll-bearer" },
    { room: 8, x: 1, y: 5, type: "bell" },
    { room: 8, x: 14, y: 9, type: "bell", phase: 75 },
    { room: 9, x: 1, y: 8, type: "bell" },
    { room: 9, x: 14, y: 4, type: "bell", phase: 75 },
    { room: 10, x: 20, y: 8, type: "bell-toller" },
    { room: 10, x: 14, y: 8, type: "scroll-bearer" },
    { room: 10, x: 27, y: 7, type: "lyre-sentry" },
  ],
  enemyTypes: {
    bell: ({ x, y, spawn }) => new GreatBell({ x, y, phase: spawn.phase ?? 0 }),
    cloud: ({ x, y, spawn }) => new CloudPlatform({
      x, y, toX: (spawn.toX ?? spawn.x) * TILE_SIZE, toY: (spawn.toY ?? spawn.y) * TILE_SIZE,
    }),
    spring: ({ x, y }) => new TrumpetSpring({ x, y }),
    "bell-toller": ({ x, y }) => new BellToller({ x, y }),
    "scroll-bearer": ({ x, y }) => new ScrollBearer({ x, y }),
    "lyre-sentry": ({ x, y }) => new LyreSentry({ x, y }),
  },
  angel: gabrielDefinition,
};
