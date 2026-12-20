import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { frameNames } from "../engine/sprite-sheet.js";
import { audio as defaultAudio } from "../audio/audio.js";
import { jingles } from "../audio/songs/index.js";
import { stages as defaultStages } from "../stages/index.js";
import { TILE_SIZE } from "./tile-map.js";
import { touchesBehaviour } from "./collision.js";
import { followX, centredX } from "./camera.js";
import { createRooms, exitCrossed, fellOut, RoomTransition } from "./rooms.js";
import { gateTouched, GateShutter, GATE_INSET } from "./chamber-gate.js";
import { World } from "./world.js";
import { drawHud } from "./hud.js";
import { Elijah } from "../player/elijah.js";
import { progress as defaultProgress } from "../engine/progress.js";
import { scenes } from "../engine/scenes.js";
import { Chamber } from "../angels/chamber.js";
import { WeaponMenu } from "../combat/weapon-menu.js";

/** Steps from a death to the restart. */
export const DEATH_STEPS = 90;
/** Steps the screen takes to fade out before a restart, and to fade back in after it. */
export const FADE_STEPS = 30;

const DEADLY = ["spikes", "pit"];
const DEFAULT_START = { room: 0, x: 2, y: 0 };
const OPPOSITE = { left: "right", right: "left", up: "down", down: "up" };

/**
 * The `stage` scene: plays one C5 stage room by room — scrolling between rooms, killing on spikes,
 * pits and empty health, restarting at the start or the checkpoint passed, opening the chamber gate
 * onto the stage's angel, pausing on the weapon menu, and playing the stage's song and the death jingle.
 *
 * Once Elijah is through the gate, a life lost restarts him there, with the angel fought anew.
 *
 * Booted with `powers: "all"`, Elijah may use every power for this stage, whatever progress says.
 */
export class StageScene {
  constructor({
    stages = defaultStages, audio = defaultAudio, random = Math.random, progress = defaultProgress,
    createPlayer = (ownsPower) => new Elijah({ ownsPower }),
    changeScene = (id, parameters) => scenes.change(id, parameters),
  } = {}) {
    this.stages = stages;
    this.audio = audio;
    this.random = random;
    this.progress = progress;
    this.createPlayer = createPlayer;
    this.changeScene = changeScene;
  }

  enter({ stageId, powers } = {}) {
    this.stage = this.stages[stageId] ?? null;
    if (!this.stage) {
      this.missingId = stageId;
      return;
    }
    this.rooms = createRooms(this.stage);
    this.tileIndex = new Map(frameNames(this.stage.tileset).map((name, index) => [name, index]));
    this.ownsPower = powers === "all" ? () => true : (weaponId) => this.progress.ownsPower(weaponId);
    this.player = this.createPlayer(this.ownsPower);
    this.world = new World({ player: this.player, audio: this.audio, random: this.random });
    this.checkpointPassed = false;
    this.chamberEntry = null;
    this.travel = { x: 0, y: 0 };
    this.restart();
  }

  /**
   * Begins a life at full health with the room's enemies back: inside the chamber gate once through
   * it, in silence for the angel's introduction; else at the checkpoint once passed, else the start.
   */
  restart() {
    const place = this.chamberEntry ?? ((this.checkpointPassed && this.stage.checkpoint) || this.stage.start || DEFAULT_START);
    this.player.reset(place.x * TILE_SIZE, place.y * TILE_SIZE);
    this.enterRoom(this.rooms[place.room]);
    this.cameraX = centredX(this.player.centreX, this.room.width);
    Object.assign(this, { state: "playing", timer: 0, transition: null, shutter: null, inChamber: false, chamber: null });
    this.fadeIn = FADE_STEPS;
    if (!this.chamberEntry) {
      this.audio.playSong(this.stage.song);
      return;
    }
    this.inChamber = true;
    this.audio.stopSong();
    this.openChamber();
  }

  /** Brings the stage's angel into the chamber, its introduction first. */
  openChamber() {
    if (!this.stage.angel) return;
    this.chamber = new Chamber({
      definition: this.stage.angel, world: this.world, player: this.player, room: this.room,
      audio: this.audio, progress: this.progress, seed: Math.floor(this.random() * 2 ** 32),
    });
  }

  enterRoom(room) {
    this.room = room;
    this.world.enterRoom(room, this.stage.spawns, this.stage.enemyTypes);
    if (this.stage.checkpoint?.room === room.index) this.checkpointPassed = true;
  }

  update(input) {
    if (!this.stage) return;
    if (this.state === "paused") {
      this.stepMenu(input);
      return;
    }
    if (this.fadeIn > 0) this.fadeIn -= 1;
    if (this.state === "dying") {
      this.timer += 1;
      this.player.stepDying();
      if (this.timer >= DEATH_STEPS) this.restart();
    } else if (this.state === "opening") {
      this.shutter.step();
      if (this.shutter.done) this.beginTransition(this.shutter.side, GATE_INSET);
    } else if (this.state === "scrolling") {
      this.advanceTransition();
    } else if (this.state === "closing") {
      this.shutter.step();
      if (!this.shutter.done) return;
      Object.assign(this, { state: "playing", shutter: null });
      this.openChamber();
    } else if (this.chamber && !this.chamber.fighting) {
      const next = this.chamber.step();
      if (next) this.changeScene(next.sceneId, next.parameters);
    } else if (input.pressed("start")) {
      this.menu = new WeaponMenu({ player: this.player, ownsPower: this.ownsPower, playEffect: (name) => this.audio.playEffect(name) });
      this.state = "paused";
    } else {
      this.world.cameraX = this.cameraX;
      this.world.step(input);
      if (!this.chamber?.checkDefeat()) this.afterStep();
    }
  }

  /** While paused nothing moves and no timer runs (BR5.4); only the menu answers the keys. */
  stepMenu(input) {
    const choice = this.menu.update(input);
    if (!choice) return;
    if (choice.weaponId) this.player.equip(choice.weaponId, this.world);
    Object.assign(this, { state: "playing", menu: null });
  }

  afterStep() {
    const { player, room } = this;
    if (player.health <= 0 || touchesBehaviour(player, this.world.behaviourAt, DEADLY) || fellOut(room, player)) {
      this.die();
      return;
    }
    const side = exitCrossed(room, player);
    if (side) {
      this.beginTransition(side, 0);
      return;
    }
    const gateSide = gateTouched(player, room);
    if (gateSide) {
      this.shutter = Object.assign(GateShutter.opening(room, player, gateSide), { side: gateSide });
      this.state = "opening";
      this.audio.playEffect("gate-open");
      return;
    }
    const cameraX = followX(this.cameraX, player.centreX, room.width);
    this.travel.x += cameraX - this.cameraX;
    this.cameraX = cameraX;
  }

  die() {
    Object.assign(this, { state: "dying", timer: 0 });
    this.player.die(this.world);
    this.audio.playJingle(jingles.death);
  }

  beginTransition(side, inset) {
    const to = this.rooms[this.room.exits[side]];
    this.transition = new RoomTransition({ from: this.room, to, side, cameraX: this.cameraX, box: this.player, inset });
    this.state = "scrolling";
  }

  advanceTransition() {
    const transition = this.transition;
    transition.step();
    Object.assign(this.player, transition.playerPosition());
    if (!transition.done) return;
    this.travel.x += transition.offset.x;
    this.travel.y += transition.offset.y;
    this.cameraX = transition.toCameraX;
    this.transition = null;
    this.enterRoom(transition.to);
    if (!this.shutter) {
      this.state = "playing";
      return;
    }
    this.shutter = GateShutter.closingBehind(transition.to, OPPOSITE[transition.side]);
    Object.assign(this, { state: "closing", inChamber: true });
    this.chamberEntry = {
      room: this.room.index,
      x: Math.floor(this.player.centreX / TILE_SIZE),
      y: Math.floor((this.player.y + this.player.height - 1) / TILE_SIZE),
    };
    this.audio.stopSong();
  }

  draw(screen) {
    if (!this.stage) {
      drawMissing(screen, this.missingId);
      return;
    }
    screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, "#000000");
    if (this.state === "scrolling") {
      const { from, to } = this.transition.cameras();
      const progress = this.transition.progress;
      this.stage.backdrop?.draw(screen, {
        ...from,
        travelX: this.travel.x + progress * this.transition.offset.x,
        travelY: this.travel.y + progress * this.transition.offset.y,
      });
      this.drawRoom(screen, this.transition.from, from);
      this.world.draw(screen, from);
      this.drawRoom(screen, this.transition.to, to);
      this.player.draw(screen, to);
    } else {
      const camera = { x: this.cameraX + this.world.shakeOffset(), y: 0 };
      this.stage.backdrop?.draw(screen, { ...camera, travelX: this.travel.x, travelY: this.travel.y });
      this.drawRoom(screen, this.room, camera);
      this.world.draw(screen, camera);
      this.player.draw(screen, camera);
      this.chamber?.draw(screen, camera);
    }
    drawHud(screen, this.player);
    this.drawFade(screen);
    // The pause screen sits above everything, a fade frozen by the pause included.
    this.menu?.draw(screen);
  }

  drawFade(screen) {
    const fade = this.state === "dying" ? (this.timer - (DEATH_STEPS - FADE_STEPS)) / FADE_STEPS : this.fadeIn / FADE_STEPS;
    if (fade <= 0) return;
    screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, `rgba(0, 0, 0, ${Math.min(1, fade)})`);
    // The light Elijah takes form in shines through the fade-in it happens during.
    if (this.player.appearing && this.state === "playing") this.player.draw(screen, { x: this.cameraX, y: 0 });
  }

  drawRoom(screen, room, camera) {
    const firstColumn = Math.max(0, Math.floor(camera.x / TILE_SIZE));
    const lastColumn = Math.min(room.columnCount - 1, firstColumn + LOGICAL_WIDTH / TILE_SIZE);
    for (let row = 0; row < room.rowCount; row += 1) {
      for (let column = firstColumn; column <= lastColumn; column += 1) {
        const frame = room.frameAt(column, row);
        if (!frame || this.shutter?.hides(room, column, row)) continue;
        screen.drawTile(this.stage.tileset, this.tileIndex.get(frame), column * TILE_SIZE - camera.x, row * TILE_SIZE - camera.y);
      }
    }
  }

  exit() {}
}

function drawMissing(screen, stageId) {
  const message = `UNKNOWN STAGE: ${stageId}`.slice(0, 32);
  screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, "#000000");
  screen.drawText(message, Math.floor((LOGICAL_WIDTH - message.length * 8) / 2), 108, "#ff5050");
}
