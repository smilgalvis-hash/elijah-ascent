import { TILE_SIZE } from "../world/tile-map.js";
import {
  RUN_SPEED, JUMP_SPEED, GRAVITY, MAXIMUM_FALL_SPEED, JUMP_CUT_SPEED, CLIMB_SPEED, JUMP_BUFFER_STEPS,
  COYOTE_STEPS,
} from "./constants.js";

const tileOf = (edge) => Math.floor(edge / TILE_SIZE);
const tileBefore = (edge) => Math.ceil(edge / TILE_SIZE) - 1;

/** A body at rest, standing nowhere yet: the movement state at the start of a life. */
export function restingBody(x, y, width, height) {
  return {
    x, y, width, height, vx: 0, vy: 0, facing: 1, onGround: false, standingOn: null, climbing: false,
    jumping: false, stepsSinceJumpPressed: Infinity, stepsAirborne: Infinity,
  };
}

/** The controls the movement step reads, from a C2 input snapshot. */
export function controlsFrom(input) {
  const axis = (negative, positive) => (input.held(positive) ? 1 : 0) - (input.held(negative) ? 1 : 0);
  return {
    direction: axis("left", "right"),
    vertical: axis("up", "down"),
    jumpPressed: input.pressed("jump"),
    jumpHeld: input.held("jump"),
    knockback: 0,
  };
}

/**
 * One step of Elijah's movement: running with no slide, a jump whose height follows how long it is
 * held, a jump forgiven when pressed just before landing or just after leaving a ledge, and ladders.
 *
 * It is a pure function of the body, the controls and the terrain, which answers how a box moving by
 * `dx`, `dy` is stopped (`move(box, dx, dy, options)`) and what a tile is (`behaviourAt`). It returns
 * the next body, and whether he `jumped` or `landed` on this step. A non-zero `controls.knockback`
 * drives him at that speed with his controls taken from him.
 */
export function stepMovement(body, controls, terrain) {
  const next = { ...body, stepsSinceJumpPressed: controls.jumpPressed ? 0 : body.stepsSinceJumpPressed + 1 };
  const steered = controls.knockback === 0;
  if (steered && controls.direction !== 0) next.facing = controls.direction;
  if (steered && !next.climbing) grabLadder(next, controls, terrain);
  if (next.climbing) return climb(next, controls, terrain);

  next.vx = steered ? controls.direction * RUN_SPEED : controls.knockback;
  let jumped = steered && canJump(next) && takeJump(next);
  if (next.jumping && !controls.jumpHeld && next.vy < JUMP_CUT_SPEED) next.vy = JUMP_CUT_SPEED;

  const wasOnGround = next.onGround;
  const moved = terrain.move(next, next.vx, next.vy);
  Object.assign(next, { x: moved.x, y: moved.y, onGround: moved.landed, standingOn: moved.platform ?? null });
  if (moved.blockedY) next.vy = 0;
  next.vy = Math.min(next.vy + GRAVITY, MAXIMUM_FALL_SPEED);
  if (next.vy >= 0 || next.onGround) next.jumping = false;
  next.stepsAirborne = next.onGround ? 0 : next.stepsAirborne + 1;
  const landed = next.onGround && !wasOnGround;
  if (steered && landed && !jumped) jumped = takeJump(next);
  return { body: next, jumped, landed };
}

/** On the ground, or falling within a few steps of leaving it. */
function canJump(body) {
  return body.onGround || (body.vy >= 0 && body.stepsAirborne <= COYOTE_STEPS);
}

/** Leaves the ground if a jump was pressed within the buffer; answers whether he did. */
function takeJump(body) {
  if (body.stepsSinceJumpPressed > JUMP_BUFFER_STEPS) return false;
  Object.assign(body, {
    vy: JUMP_SPEED, jumping: true, onGround: false, standingOn: null, stepsSinceJumpPressed: Infinity,
    stepsAirborne: Infinity,
  });
  return true;
}

const ladderColumn = (body) => tileOf(body.x + body.width / 2);

function onLadder(body, terrain) {
  const column = ladderColumn(body);
  for (let row = tileOf(body.y); row <= tileBefore(body.y + body.height); row += 1) {
    if (terrain.behaviourAt(column, row) === "ladder") return true;
  }
  return false;
}

/** Takes hold of a ladder he is in front of and reaching up, or standing on top of and stepping down. */
function grabLadder(body, controls, terrain) {
  const reaching = controls.vertical < 0 && onLadder(body, terrain);
  const stepping = controls.vertical > 0 && body.onGround
    && terrain.behaviourAt(ladderColumn(body), tileOf(body.y + body.height)) === "ladder";
  if (!reaching && !stepping) return;
  Object.assign(body, {
    climbing: true, x: ladderColumn(body) * TILE_SIZE + (TILE_SIZE - body.width) / 2, vx: 0, vy: 0,
    onGround: false, standingOn: null, jumping: false,
  });
}

/** Climbs up or down; jump lets go, and climbing off the top stands him on it. */
function climb(body, controls, terrain) {
  if (controls.jumpPressed) {
    Object.assign(body, { climbing: false, stepsSinceJumpPressed: Infinity });
    return { body, jumped: false, landed: false };
  }
  const direction = controls.vertical;
  const moved = terrain.move(body, 0, direction * CLIMB_SPEED, { passOneWay: true });
  Object.assign(body, { x: moved.x, y: moved.y });
  if (moved.landed) Object.assign(body, { climbing: false, onGround: true, stepsAirborne: 0 });
  if (body.climbing && !onLadder(body, terrain)) {
    body.climbing = false;
    if (direction < 0) {
      body.y = Math.ceil((body.y + body.height) / TILE_SIZE) * TILE_SIZE - body.height;
      Object.assign(body, { onGround: true, stepsAirborne: 0 });
    }
  }
  return { body, jumped: false, landed: false };
}
