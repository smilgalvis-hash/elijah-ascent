import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { audio } from "../audio/audio.js";
import { songs, jingles } from "../audio/songs/index.js";
import { EFFECT_NAMES } from "../audio/effects.js";

const LIST_TOP = 24;
const ROW_HEIGHT = 9;
const VISIBLE_ROWS = 18;
const TAGS = { song: "SONG", jingle: "JINGLE", effect: "SFX" };
const BACKGROUND = "#101828";
const DIM = "#8890b0";
const BRIGHT = "#f8f0d0";
const HIGHLIGHT = "#304078";
const ACCENT = "#f8d040";

/**
 * The `jukebox` scene, where an engineer auditions every registered song, jingle and C4 effect by
 * ear (W2): up and down choose, Z plays and X stops.
 */
export class Jukebox {
  constructor({ player = audio, songList = songs, jingleList = jingles, effectNames = EFFECT_NAMES } = {}) {
    this.player = player;
    this.entries = [
      ...Object.entries(songList).map(([id, song]) => ({ kind: "song", id, label: song.title, song })),
      ...Object.entries(jingleList).map(([id, song]) => ({ kind: "jingle", id, label: song.title, song })),
      ...effectNames.map((name) => ({ kind: "effect", id: name, label: name })),
    ];
  }

  enter() {
    this.selected = 0;
    this.top = 0;
    this.status = "STOPPED";
  }

  update(input) {
    if (input.pressed("up")) this.choose(this.selected - 1);
    if (input.pressed("down")) this.choose(this.selected + 1);
    if (input.pressed("jump")) this.play(this.entries[this.selected]);
    if (input.pressed("fire")) {
      this.player.stopSong();
      this.status = "STOPPED";
    }
  }

  choose(index) {
    this.selected = (index + this.entries.length) % this.entries.length;
    if (this.selected < this.top) this.top = this.selected;
    if (this.selected >= this.top + VISIBLE_ROWS) this.top = this.selected - VISIBLE_ROWS + 1;
  }

  play(entry) {
    if (entry.kind === "song") this.player.playSong(entry.song);
    if (entry.kind === "jingle") this.player.playJingle(entry.song);
    if (entry.kind === "effect") this.player.playEffect(entry.id);
    this.status = `${TAGS[entry.kind]}: ${entry.label}`.toUpperCase();
  }

  draw(screen) {
    screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, BACKGROUND);
    screen.drawText("JUKEBOX", 8, 8, ACCENT);
    const count = `${this.selected + 1}/${this.entries.length}`;
    screen.drawText(count, LOGICAL_WIDTH - 8 - count.length * 8, 8, DIM);
    this.entries.slice(this.top, this.top + VISIBLE_ROWS).forEach((entry, row) => {
      const y = LIST_TOP + row * ROW_HEIGHT;
      const chosen = this.top + row === this.selected;
      if (chosen) screen.fillRectangle(4, y - 1, LOGICAL_WIDTH - 8, ROW_HEIGHT, HIGHLIGHT);
      screen.drawText(TAGS[entry.kind], 8, y, chosen ? ACCENT : DIM);
      screen.drawText(entry.label.toUpperCase().slice(0, 22), 64, y, chosen ? BRIGHT : DIM);
    });
    screen.drawText(this.status.slice(0, 30), 8, 194, BRIGHT);
    screen.drawText("UP/DOWN  Z PLAY  X STOP", 8, 208, DIM);
  }

  exit() {
    this.player.stopSong();
  }
}
