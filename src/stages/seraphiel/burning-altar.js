import { theBurningAltar } from "../../audio/songs/the-burning-altar.js";
import { altarTileset } from "./altar-tileset.js";
import { altarBackdrop } from "./altar-backdrop.js";
import { FireJet } from "./fire-jet.js";
import { CoalPlatform } from "./coal-platform.js";
import { CenserSwing } from "./censer-swing.js";
import { EmberWisp } from "./ember-wisp.js";
import { CenserKeeper } from "./censer-keeper.js";
import { CoalHopper } from "./coal-hopper.js";
import { seraphielDefinition } from "./seraphiel.js";

/**
 * The Burning Altar, Seraphiel's trial of timing and nerve (FR6): twelve rooms down through a
 * temple of fire to the chamber where the seraph waits. Fire jets, sinking coals over molten light
 * and swinging censers are each first met over safe ground; room 5 holds the checkpoint before
 * the inner sanctum, and the chamber gate stands in room 12.
 *
 * The rooms are numbered from 1 here, as the trial is described; each is the room at its number
 * less one. Tiles beyond the shared ones: `%` a carved gold column, `|` a dim column behind the
 * play, `m` the depths of the molten light, and `u` and `n` the floor and ceiling nozzles a fire
 * jet bursts from.
 */
export const burningAltar = {
  id: "seraphiel",
  title: "The Burning Altar",
  angelId: "seraphiel",
  tileset: altarTileset,
  palette: altarTileset.palette,
  song: theBurningAltar,
  backdrop: altarBackdrop,
  tileTypes: {
    "%": { behaviour: "solid", frame: "column" },
    "|": { behaviour: "empty", frame: "pillar" },
    m: { behaviour: "pit", frame: "molten" },
    u: { behaviour: "solid", frame: "nozzle-up" },
    n: { behaviour: "solid", frame: "nozzle-down" },
  },
  rooms: [
    {
      // 1 — the entrance hall: two floor jets, met on safe floor, bursting on different beats.
      exits: { right: 1 },
      tiles: [
        "################",
        "################",
        "#..|.........|..",
        "#..|.........|..",
        "#..|.........|..",
        "#..|.........|..",
        "#..|.........|..",
        "#..|.........|..",
        "#..|.........|..",
        "#..|.........|..",
        "#..|.........|..",
        "#..|.........|..",
        "#######u###u####",
        "################",
      ],
    },
    {
      // 2 — a low vault with two ceiling jets that reach the floor, then a floor jet.
      exits: { left: 0, right: 2 },
      tiles: [
        "################",
        "################",
        "..|..........|..",
        "..|..........|..",
        "..|..........|..",
        "..|..........|..",
        "..|..........|..",
        "..|..........|..",
        ".....%n%%n%.....",
        "..|..........|..",
        "..|..........|..",
        "..|..........|..",
        "#############u##",
        "################",
      ],
    },
    {
      // 3 — the shaft down, with a floor jet on either side of its mouth.
      exits: { left: 1, down: 3 },
      tiles: [
        "################",
        "################",
        "..|.........|..#",
        "..|.........|..#",
        "..|.........|..#",
        "..|.........|..#",
        "..|.........|..#",
        "..|.........|..#",
        "..|.........|..#",
        "..|.........|..#",
        "..|.........|..#",
        "..|.........|..#",
        "#####u#..#u#####",
        "#######..#######",
      ],
    },
    {
      // 4 — two screens: the landing under the shaft, a coal that sinks onto stone to climb the
      // wall, then three coals over the molten light.
      widthInScreens: 2,
      exits: { right: 4 },
      tiles: [
        "#######..#######################",
        "#######..#######################",
        "#######..#######################",
        "#..|.........|.......|........|.",
        "#..|.........|.......|........|.",
        "#..|.........|.......|........|.",
        "#..|.........|.......|........|.",
        "#..|.........|.......|........|.",
        "#..|.........|##.....|........|.",
        "#..|.........|##.....|........|.",
        "#..|.........|##.....|......####",
        "#..|.........|##.....|......####",
        "################~~~~~~~~~~~~####",
        "################mmmmmmmmmmmm####",
      ],
    },
    {
      // 5 — the checkpoint before the inner sanctum, under carved gold.
      exits: { left: 3, right: 5 },
      tiles: [
        "################",
        "################",
        "....%......%....",
        "....%......%....",
        "....%......%....",
        "....%......%....",
        "....%......%....",
        "...=%=....=%=...",
        "................",
        "................",
        "################",
        "################",
        "################",
        "################",
      ],
    },
    {
      // 6 — a censer swinging over a safe trench, out of which the floor climbs back.
      exits: { left: 4, right: 6 },
      tiles: [
        "################",
        "################",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........####",
        "..|.........####",
        "####........####",
        "####........####",
        "################",
        "################",
      ],
    },
    {
      // 7 — two censers over the molten light, swinging against each other.
      exits: { left: 5, right: 7 },
      tiles: [
        "################",
        "################",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "##.............#",
        "##.............#",
        "##.............#",
        "##.............#",
        "##~~~~~~~~~~~~~#",
        "##mmmmmmmmmmmmm#",
      ],
    },
    {
      // 8 — two screens of rhythm corridor: floor and ceiling jets in turn, bursting one after
      // another down its length, a beat apart.
      widthInScreens: 2,
      exits: { left: 6, right: 8 },
      tiles: [
        "################################",
        "################################",
        "################################",
        "################################",
        "########n#######n#######n#######",
        "................................",
        "................................",
        "................................",
        "####u#######u#######u#######u###",
        "################################",
        "################################",
        "################################",
        "################################",
        "################################",
      ],
    },
    {
      // 9 — the climb up sinking coals over the molten light.
      exits: { left: 7, right: 9 },
      tiles: [
        "................",
        "................",
        ".............###",
        ".............###",
        ".............###",
        ".............###",
        ".............###",
        ".............###",
        "###..........###",
        "###..........###",
        "###..........###",
        "###..........###",
        "###~~~~~~~~~~###",
        "###mmmmmmmmmm###",
      ],
    },
    {
      // 10 — a drop to a hall where a censer keeper throws sparks, ember wisps drift and floor
      // jets keep their rhythm.
      exits: { left: 8, right: 10 },
      tiles: [
        "................",
        "................",
        "####............",
        "####............",
        "####|.......|...",
        "####|.......|...",
        "####|.......|...",
        "####|.......|...",
        "####|.......|...",
        "####|.......|...",
        "####|.......|...",
        "####|.......|...",
        "########u#####u#",
        "################",
      ],
    },
    {
      // 11 — coal hoppers among floor jets.
      exits: { left: 9, right: 11 },
      tiles: [
        "################",
        "################",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "..|.........|...",
        "#####u#####u####",
        "################",
      ],
    },
    {
      // 12 — the hall before the chamber gate.
      exits: { left: 10, right: 12 },
      tiles: [
        "################",
        "################",
        "...|........|..#",
        "...|........|..#",
        "...|........|..#",
        "...|........|..#",
        "...|........|..#",
        "...|........|..#",
        "...|........|..#",
        "...|........|..G",
        "...|........|..G",
        "...|........|..G",
        "################",
        "################",
      ],
    },
    {
      // Seraphiel's chamber, its gate shut behind Elijah.
      exits: {},
      tiles: [
        "################",
        "#...|......|...#",
        "#...|......|...#",
        "#...|......|...#",
        "#...|......|...#",
        "#...|......|...#",
        "#...|......|...#",
        "#...|......|...#",
        "#...|......|...#",
        "G...|......|...#",
        "G...|......|...#",
        "G...|......|...#",
        "################",
        "################",
      ],
    },
  ],
  start: { room: 0, x: 2, y: 11 },
  checkpoint: { room: 4, x: 1, y: 9 },
  spawns: [
    { room: 0, x: 7, y: 12, type: "fire-jet", beat: 0 },
    { room: 0, x: 11, y: 12, type: "fire-jet", beat: 1 },
    { room: 1, x: 6, y: 8, type: "fire-jet", direction: "down", beat: 0 },
    { room: 1, x: 9, y: 8, type: "fire-jet", direction: "down", beat: 1 },
    { room: 1, x: 13, y: 12, type: "fire-jet", beat: 2 },
    { room: 2, x: 5, y: 12, type: "fire-jet", beat: 0 },
    { room: 2, x: 10, y: 12, type: "fire-jet", beat: 1 },
    { room: 3, x: 11, y: 10, type: "coal-platform" },
    { room: 3, x: 17, y: 10, type: "coal-platform" },
    { room: 3, x: 21, y: 10, type: "coal-platform" },
    { room: 3, x: 25, y: 10, type: "coal-platform" },
    { room: 5, x: 7, y: 1, type: "censer", chain: 8, amplitude: 0.384 },
    { room: 6, x: 5, y: 1, type: "censer", chain: 7, amplitude: 0.271 },
    { room: 6, x: 11, y: 1, type: "censer", chain: 7, amplitude: 0.271, phase: 0.5 },
    { room: 7, x: 4, y: 8, type: "fire-jet", beat: 0 },
    { room: 7, x: 8, y: 4, type: "fire-jet", direction: "down", beat: 1 },
    { room: 7, x: 12, y: 8, type: "fire-jet", beat: 2 },
    { room: 7, x: 16, y: 4, type: "fire-jet", direction: "down", beat: 0 },
    { room: 7, x: 20, y: 8, type: "fire-jet", beat: 1 },
    { room: 7, x: 24, y: 4, type: "fire-jet", direction: "down", beat: 2 },
    { room: 7, x: 28, y: 8, type: "fire-jet", beat: 0 },
    { room: 8, x: 4, y: 7, type: "coal-platform" },
    { room: 8, x: 7, y: 5, type: "coal-platform" },
    { room: 8, x: 10, y: 3, type: "coal-platform" },
    { room: 9, x: 8, y: 12, type: "fire-jet", beat: 0 },
    { room: 9, x: 14, y: 12, type: "fire-jet", beat: 1 },
    { room: 9, x: 11, y: 11, type: "censer-keeper" },
    { room: 9, x: 12, y: 3, type: "ember-wisp" },
    { room: 10, x: 5, y: 12, type: "fire-jet", beat: 0 },
    { room: 10, x: 11, y: 12, type: "fire-jet", beat: 1 },
    { room: 10, x: 8, y: 11, type: "coal-hopper" },
    { room: 10, x: 14, y: 11, type: "coal-hopper" },
    { room: 10, x: 13, y: 4, type: "ember-wisp" },
  ],
  enemyTypes: {
    "fire-jet": ({ x, y, spawn }) => new FireJet({ x, y, direction: spawn.direction, beat: spawn.beat }),
    "coal-platform": ({ x, y }) => new CoalPlatform({ x, y }),
    censer: ({ x, y, spawn }) => new CenserSwing({ x, y, chain: spawn.chain, amplitude: spawn.amplitude, phase: spawn.phase }),
    "ember-wisp": ({ x, y }) => new EmberWisp({ x, y }),
    "censer-keeper": ({ x, y }) => new CenserKeeper({ x, y }),
    "coal-hopper": ({ x, y }) => new CoalHopper({ x, y }),
  },
  angel: seraphielDefinition,
};
