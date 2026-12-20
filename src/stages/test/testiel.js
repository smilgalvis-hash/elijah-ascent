import { Entity, overlaps } from "../../world/entity.js";
import { CHOOSE } from "../../angels/angel.js";
import { randomInteger } from "../../angels/seeded-random.js";

/** Steps Testiel crouches before a hop, and spreads its wings before an orb (BR6.2). */
export const HOP_WIND_UP = 20;
export const FIRE_WIND_UP = 24;
/** Steps Testiel holds still after an orb leaves its hand. */
export const FIRE_RECOVERY = 30;
/** The shortest and longest rest between two actions, in steps. */
export const REST_STEPS = Object.freeze({ shortest: 16, longest: 48 });
export const HOP_SPEED = Object.freeze({ x: 1.25, y: -4.5 });
/** Pixels per step the orb drifts, and what it costs Elijah. */
export const ORB_SPEED = 1;
export const ORB_DAMAGE = 2;

export const testielSheet = {
  name: "testiel",
  palette: ["transparent", "#26262e", "#55555f", "#84848f", "#b4b4bc", "#e4e4e8", "#303040", "#d8d8b8", "#fff6c8"],
  frameWidth: 32,
  frameHeight: 32,
  frames: {
    "stand": [
      "................................",
      "............77777777............",
      "...........7........7...........",
      "............77777777............",
      "............11115111............",
      "...........1333333331...........",
      "...........13333333351..........",
      "..........135555555531..........",
      "...........15555555551..........",
      "..........1555655565551.........",
      "...........15565556551..........",
      "...........15555555551..........",
      "......11111144444444511111......",
      ".....1343441444444441443431.....",
      ".....1255551144454411555521.....",
      "....134434411455554114434431....",
      "....125555511355553115555521....",
      "....134434414455554414434431....",
      "....125555514455554415555521....",
      ".....1343441445555441443431.....",
      ".....1255554335555334555521.....",
      "......13344444555544444331......",
      "......12555444555544455521......",
      ".......134444455554444431.......",
      ".......125333355553333521.......",
      "........1144445555444411........",
      "........1444445555444441........",
      "........1444444444444441........",
      "........1333333333333331........",
      ".......144442222222244441.......",
      "........1111111111111111........",
      "................................",
    ],
    "crouch": [
      "................................",
      "................................",
      "................................",
      "................................",
      "............77777777............",
      "...........7........7...........",
      "............77777777............",
      "............11115111............",
      "...........1333333331...........",
      "...........13333333351..........",
      "..........135555555531..........",
      "...........15555555551..........",
      "......11111555655565551111......",
      ".....1343441556555655443431.....",
      ".....1255551555555555555521.....",
      "....134434414444444454434431....",
      "....125555514444444415555521....",
      "....134434411444544114434431....",
      "....125555511455554115555521....",
      ".....1343441135555311443431.....",
      ".....1255551445555441555521.....",
      "......13344144555544144331......",
      "......12555144555544155521......",
      ".......134443355553344431.......",
      ".......125544455554445521.......",
      "........1114445555444111........",
      ".........14444555544441.........",
      ".........13333555533331.........",
      "........1144445555444411........",
      ".......144442222222244441.......",
      "........1111111111111111........",
      "................................",
    ],
    "hop": [
      "................................",
      "............77777777............",
      "...........7........7...........",
      "............77777777............",
      "........111.11115111.111........",
      ".......134413333333314431.......",
      "......11255133333333555211......",
      ".....1343443555555553443431.....",
      "....112555515555555555555211....",
      "...13344344555655565554344331...",
      "...12555555155655565555555521...",
      "..1343443441555555555443443431..",
      "..1255555551444444445555555521..",
      "...13344344144444444144344331...",
      "...12555555114445441155555521...",
      "....113434411455554114434311....",
      ".....1255551135555311555521.....",
      "......11344144555544144311......",
      ".......125514455554415521.......",
      "........1111445555441111........",
      "..........143355553341..........",
      "..........144455554441..........",
      "..........144455554441..........",
      ".........14444555544441.........",
      ".........13333555533331.........",
      ".........14444555544441.........",
      "........1444445555444441........",
      "........1444444444444441........",
      "........1333333333333331........",
      ".......144442222222244441.......",
      "........1111111111111111........",
      "................................",
    ],
    "charge": [
      "................................",
      "............77777777............",
      "...........7........7...........",
      "............77777777............",
      "............11115111............",
      "...........1333333331...........",
      "...........13333333351..........",
      ".......111135555555531111.......",
      "......13344155555555544331......",
      "...11112555555655565555521111...",
      "..1343443441556555655443443431..",
      ".112555555515555555555555555211.",
      "13344344344144444444544344344331",
      "12555555555144444444155555555521",
      "13344344344114445441144344344331",
      "12555555555114555541155555555521",
      ".134434434411355553114434434431.",
      ".125555555514455554415585555521.",
      "..1133443441445555441488843311..",
      "...12555555144555544188588521...",
      "....111334433355553334888.11....",
      "......12555444555544455821......",
      ".......1111444555544411.1.......",
      ".........14444555544441.........",
      ".........13333555533331.........",
      ".........14444555544441.........",
      "........1444445555444441........",
      "........1444444444444441........",
      "........1333333333333331........",
      ".......144442222222244441.......",
      "........1111111111111111........",
      "................................",
    ],
  },
};

export const orbSheet = {
  name: "testiel-orb",
  palette: ["transparent", "#55555f", "#b4b4bc", "#fff6c8"],
  frameWidth: 8,
  frameHeight: 8,
  frames: {
    orb: ["..1111..", ".122221.", "12233221", "12333321", "12333321", "12233221", ".122221.", "..1111.."],
  },
};

/** Testiel's one attack: a slow grey orb that drifts straight on until it strikes Elijah or a wall. */
export class TestielOrb extends Entity {
  constructor({ x, y, facing }) {
    super({ x: x - 4, y: y - 4, width: 8, height: 8 });
    this.vx = facing * ORB_SPEED;
    this.hostileProjectile = true;
  }

  update(world) {
    this.x += this.vx;
    if (this.x + this.width < 0 || this.x > world.room.width || world.isSolidAt(this.centreX, this.centreY)) {
      this.isAlive = false;
      return;
    }
    if (!overlaps(this, world.player)) return;
    world.hurtPlayer(ORB_DAMAGE);
    this.isAlive = false;
  }

  draw(screen, camera) {
    screen.drawSprite(orbSheet, "orb", this.x - camera.x, this.y - camera.y);
  }
}

/** Testiel's three patterns: a rest of seeded length between actions, then a hop or an orb in turn. */
const patterns = {
  rest: {
    enter(angel) {
      Object.assign(angel, { vx: 0, frame: "stand" });
      angel.memory.restSteps = randomInteger(angel.random, REST_STEPS.shortest, REST_STEPS.longest);
    },
    update(angel, world) {
      angel.faceToward(world.player);
      return angel.patternSteps >= angel.memory.restSteps ? CHOOSE : null;
    },
  },
  hop: {
    enter(angel, world) {
      Object.assign(angel, { vx: 0, frame: "crouch" });
      angel.faceToward(world.player);
      angel.memory.lastAction = "hop";
    },
    update(angel) {
      if (angel.patternSteps <= HOP_WIND_UP) return null;
      if (angel.patternSteps === HOP_WIND_UP + 1) {
        Object.assign(angel, { vx: angel.facing * HOP_SPEED.x, vy: HOP_SPEED.y, frame: "hop" });
        return null;
      }
      if (angel.blockedX) angel.vx = 0;
      if (!angel.onGround) return null;
      angel.vx = 0;
      return CHOOSE;
    },
  },
  fire: {
    enter(angel, world) {
      Object.assign(angel, { vx: 0, frame: "charge" });
      angel.faceToward(world.player);
      angel.memory.lastAction = "fire";
    },
    update(angel, world) {
      if (angel.patternSteps === FIRE_WIND_UP) {
        const handX = angel.facing > 0 ? angel.x + angel.width : angel.x;
        world.spawn(new TestielOrb({ x: handX, y: angel.y + 19, facing: angel.facing }));
        angel.frame = "stand";
      }
      return angel.patternSteps >= FIRE_WIND_UP + FIRE_RECOVERY ? CHOOSE : null;
    },
  },
};

/**
 * Testiel, the test stage's placeholder angel (W2): a grey winged figure that rests, hops at
 * Elijah, rests, and fires one slow orb, over and over. It grants no power and clears no trial.
 */
export const testielDefinition = {
  id: "testiel",
  name: "Testiel",
  title: "Placeholder Angel",
  sheet: testielSheet,
  power: null,
  weakness: null,
  maximumHealth: 28,
  introPose: "charge",
  patterns,
  choosePattern(angel) {
    if (angel.patternId !== "rest") return "rest";
    return angel.memory.lastAction === "hop" ? "fire" : "hop";
  },
  weaknessReaction: null,
};
