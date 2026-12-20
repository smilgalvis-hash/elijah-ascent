import { Input } from "../../src/engine/input.js";

const KEYS = { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown", jump: "KeyZ", fire: "KeyX" };

/**
 * A player at the keyboard of a stage scene: it holds keys for a number of steps or until something
 * holds, and does nothing a player could not, so a route it plays is one a person can play.
 */
export class RoutePlayer {
  constructor(scene, { limit = 1200, onStep = () => {} } = {}) {
    Object.assign(this, { scene, limit, onStep, input: new Input(), steps: 0 });
  }

  get player() {
    return this.scene.player;
  }

  /** The live entities of a kind in the current room. */
  find(name) {
    return this.scene.world.entities.filter((entity) => entity.constructor.name === name && entity.isAlive);
  }

  step() {
    this.input.step();
    this.scene.update(this.input);
    this.steps += 1;
    this.onStep(this);
  }

  hold(keys, count) {
    for (const key of keys) this.input.keyDown(KEYS[key]);
    for (let step = 0; step < count; step += 1) this.step();
    for (const key of keys) this.input.keyUp(KEYS[key]);
    this.step();
    return this;
  }

  until(done, keys = [], limit = this.limit) {
    for (const key of keys) this.input.keyDown(KEYS[key]);
    for (let steps = 0; !done(this); steps += 1) {
      if (steps >= limit) {
        for (const key of keys) this.input.keyUp(KEYS[key]);
        throw new Error(`gave up after ${limit} steps: ${this.where()}`);
      }
      this.step();
    }
    for (const key of keys) this.input.keyUp(KEYS[key]);
    this.step();
    return this;
  }

  /** Walks until the left edge of Elijah's box has passed `x`, in the direction of travel. */
  walkTo(x) {
    const direction = x > this.player.x ? "right" : "left";
    return this.until((route) => (direction === "right" ? route.player.x >= x : route.player.x <= x), [direction]);
  }

  /** A full jump with `direction` held until he lands again. */
  jump(direction, held = 20) {
    this.hold(direction ? [direction, "jump"] : ["jump"], held);
    return this.until((route) => route.player.onGround || route.player.climbing, direction ? [direction] : [], 240);
  }

  /** Hops rightward, jump after jump, until his box has passed `x`: the way up a stair. */
  hopTo(x, hops = 16) {
    for (let hop = 0; hop < hops && this.player.x < x; hop += 1) this.jump("right", 10);
    if (this.player.x < x) throw new Error(`could not hop to ${x}: ${this.where()}`);
    return this;
  }

  /** Climbs the ladder he stands at until the room changes to `room`, or until he stands on its top. */
  climb(room = null) {
    this.until((route) => route.player.climbing, ["up"], 60);
    if (room === null) return this.until((route) => !route.player.climbing && route.player.onGround, ["up"]);
    return this.until((route) => route.scene.room.index === room && route.scene.state === "playing", ["up"]);
  }

  /** Fires light bolts, tapping fire, until no `name` is left or `shots` are spent. */
  shootDown(name, shots = 12) {
    for (let shot = 0; shot < shots && this.find(name).length > 0; shot += 1) this.hold(["fire"], 1).hold([], 12);
    return this;
  }

  /** Jumps and fires once, as his bolt would leave at the height of `target`. */
  jumpShoot(target) {
    this.hold([target.centreX < this.player.centreX ? "left" : "right"], 1);
    this.input.keyDown(KEYS.jump);
    let fired = false;
    for (let step = 0; step < 60; step += 1) {
      this.step();
      const palmY = this.player.palm()[1];
      if (!fired && palmY >= target.y && palmY <= target.y + target.height) {
        this.hold(["fire"], 1);
        fired = true;
      }
      if (step > 3 && this.player.onGround) break;
    }
    this.input.keyUp(KEYS.jump);
    this.step();
    return this;
  }

  /**
   * Shoots down the scroll-bearer: waits while it is far, jump-shoots it as it comes within reach,
   * and steps out from under it when it is overhead.
   */
  shootBearer(tries = 40) {
    for (let attempt = 0; attempt < tries && this.find("ScrollBearer").length > 0; attempt += 1) {
      const bearer = this.find("ScrollBearer")[0];
      const apart = bearer.centreX - this.player.centreX;
      if (Math.abs(apart) > 64) this.hold([], 2);
      else if (Math.abs(apart) >= 28) this.jumpShoot(bearer).hold([], 4);
      else this.hold([apart > 0 ? "left" : "right"], 16);
    }
    return this;
  }

  where() {
    const { player, scene } = this;
    return `room ${scene.room.index + 1}, ${scene.state}, x ${player.x.toFixed(1)}, feet ${(player.y + player.height).toFixed(1)}, health ${player.health}`;
  }
}

const inRoom = (room) => (route) => route.scene.room.index === room && route.scene.state === "playing";

/**
 * The written route through the Herald's Tower, room by room as the playthrough note gives it,
 * from the start to the chamber gate. Each entry is one room, counted from 1, and how it is crossed.
 */
export const HERALDS_TOWER_ROUTE = [
  {
    room: 1,
    how: "Walk right under both great bells, shoot the bell-toller by the door, and walk out to the right.",
    play(route) {
      route.until((r) => !r.player.appearing).walkTo(340).shootDown("BellToller");
      route.until(inRoom(1), ["right"]);
    },
  },
  {
    room: 2,
    how: "Jump the first gap of the pit of light onto the island, jump the second, and climb the ladder.",
    play(route) {
      route.walkTo(44).jump("right").walkTo(140).jump("right").walkTo(202).climb(2);
    },
  },
  {
    room: 3,
    how: "Climb to the ledge, ride the drifting cloud left when it comes alongside, step off onto the far ledge and climb.",
    play(route) {
      const cloud = () => route.find("CloudPlatform")[0];
      route.climb().walkTo(178);
      route.until(() => cloud().x >= 116 && cloud().heading === 1);
      route.jump("left", 12);
      route.until(() => cloud().x <= 66);
      route.jump("left", 14).walkTo(26).climb(3);
    },
  },
  {
    room: 4,
    how: "From the ladder top, shoot the scroll-bearer as it comes; ride the cloud lift up, hop to the step, then the ledge, and climb.",
    play(route) {
      const cloud = () => route.find("CloudPlatform")[0];
      route.climb();
      route.shootBearer().walkTo(62);
      route.until(() => cloud().y >= 154 && cloud().heading === 0, [], 600);
      route.until((r) => r.player.standingOn === cloud(), ["right"], 60).walkTo(88);
      route.until(() => cloud().y <= 104, [], 600);
      route.jump("right", 12).walkTo(160).jump("right", 18).walkTo(194).climb(4);
    },
  },
  {
    room: 5,
    how: "The checkpoint: climb into the belfry and walk right past its bell, out of the door.",
    play(route) {
      route.climb().until(inRoom(5), ["right"]);
    },
  },
  {
    room: 6,
    how: "Step on the trumpet spring, land on the ledge above it, and climb the ladder at its left.",
    play(route) {
      route.walkTo(161).until((r) => r.player.vy > 0, [], 200).until((r) => r.player.onGround, [], 200);
      route.walkTo(97).climb(6);
    },
  },
  {
    room: 7,
    how: "Spring onto the middle ledge, spring again steering right onto the high ledge, shoot the lyre-sentry and go out to the sky.",
    play(route) {
      route.climb().walkTo(129).until((r) => r.player.vy > 0, [], 200).until((r) => r.player.onGround, [], 200);
      route.until((r) => !r.player.onGround, ["right"], 100).until((r) => r.player.onGround, ["right"], 200);
      route.hold(["right"], 1).shootDown("LyreSentry").until(inRoom(7), ["right"]);
    },
  },
  {
    room: 8,
    how: "Shoot the scroll-bearer from the first ledge, ride cloud A right, jump to the island, ride cloud B down, jump to the second island and down to the far door.",
    play(route) {
      const [cloudA, cloudB] = route.find("CloudPlatform");
      route.walkTo(48).shootBearer();
      route.until(() => cloudA.x <= 81 && cloudA.heading === 1, [], 400);
      route.until((r) => r.player.standingOn === cloudA, ["right"], 80).walkTo(120);
      route.until(() => cloudA.x >= 142, [], 400).jump("right", 14).walkTo(236);
      route.until(() => cloudB.y <= 97 && cloudB.heading === 1, [], 400).jump("right", 6);
      route.until(() => cloudB.y >= 159, [], 400).walkTo(300).jump("right", 14);
      route.walkTo(380).jump("right", 14).until(inRoom(8), ["right"]);
    },
  },
  {
    room: 9,
    how: "Zigzag up the four ledges between the two bells, right, left, right, left, and climb.",
    play(route) {
      route.walkTo(136).jump("right").walkTo(161).jump("left").walkTo(113).jump("right").walkTo(161).jump("left");
      route.walkTo(82).climb(9);
    },
  },
  {
    room: 10,
    how: "Jump up through the ledge overhead and zigzag up the other way, then climb.",
    play(route) {
      route.climb().jump(null).walkTo(97).jump("right").walkTo(145).jump("left").walkTo(97).jump("right");
      route.walkTo(161).climb(10);
    },
  },
  {
    room: 11,
    how: "Climb up and shoot the scroll-bearer as it flies in, then jump up the stairs step by step; shoot the bell-toller from the step below it and the lyre-sentry from the landing.",
    play(route) {
      route.climb().shootBearer().walkTo(190).hopTo(266);
      for (let tries = 0; tries < 12 && route.find("BellToller").length > 0; tries += 1) route.jumpShoot(route.find("BellToller")[0]).hold([], 6);
      route.hopTo(366).hold(["right"], 1).shootDown("LyreSentry").until(inRoom(11), ["right"]);
    },
  },
  {
    room: 12,
    how: "Walk down the stair under the stars and into the chamber gate.",
    play(route) {
      route.until((r) => r.scene.state !== "playing", ["right"]);
      route.until((r) => r.scene.inChamber && r.scene.state === "playing", [], 300);
    },
  },
];

/** Plays the whole route from the stage's start; `onRoom(room, route)` is told as each room begins. */
export function playHeraldsTower(scene, { onRoom = () => {}, onStep } = {}) {
  const route = new RoutePlayer(scene, { onStep });
  for (const leg of HERALDS_TOWER_ROUTE) {
    onRoom(leg.room, route);
    leg.play(route);
  }
  return route;
}
