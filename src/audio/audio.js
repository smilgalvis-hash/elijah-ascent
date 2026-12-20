import { Sequencer } from "./schedule.js";
import { Synthesiser } from "./synthesiser.js";
import { EFFECTS } from "./effects.js";

const LOOK_AHEAD = 0.15;
const PUMP_MILLISECONDS = 25;
const START_DELAY = 0.03;

/**
 * The C4 audio API every screen plays its music and sound through.
 *
 * It respects the browser (NFR7): no AudioContext exists until `unlock()` is called from the
 * player's first key press or click. A song asked for before then starts on unlock; jingles and
 * effects asked for before then are dropped, as they belong to a moment already gone.
 */
export class AudioPlayer {
  constructor({
    createContext = () => new globalThis.AudioContext(),
    startTimer = (pump) => globalThis.setInterval(pump, PUMP_MILLISECONDS),
  } = {}) {
    this.createContext = createContext;
    this.startTimer = startTimer;
    this.context = null;
    this.synthesiser = null;
    this.sequencer = new Sequencer();
    this.pendingSong = null;
    this.muted = false;
  }

  /** Called from a user gesture: creates or resumes the AudioContext, then starts any song asked for. */
  unlock() {
    if (!this.context) {
      this.context = this.createContext();
      this.synthesiser = new Synthesiser(this.context, { muted: this.muted });
      this.startTimer(() => this.pump());
    }
    if (this.context.state !== "running") this.context.resume();
    if (this.pendingSong) {
      const song = this.pendingSong;
      this.pendingSong = null;
      this.playSong(song);
    }
  }

  get unlocked() {
    return this.context !== null;
  }

  /** Plays a C4 song from its start, looping from `loopFromBar`; after a jingle, once it ends. */
  playSong(song) {
    if (!this.unlocked) {
      this.pendingSong = song;
      return;
    }
    this.command((time) => this.sequencer.playSong(song, time));
  }

  stopSong() {
    this.pendingSong = null;
    if (this.unlocked) this.command((time) => this.sequencer.stopSong(time));
  }

  /** Plays a C4 song once over the current song, which then resumes from where it paused. */
  playJingle(song) {
    if (this.unlocked) this.command((time) => this.sequencer.playJingle(song, time));
  }

  /** Plays one named C4 effect over whatever is sounding. */
  playEffect(name) {
    const layers = EFFECTS[name];
    if (!layers) throw new Error(`Unknown sound effect "${name}"`);
    if (this.unlocked) this.synthesiser.playEffect(layers);
  }

  /** Silences or restores all sound, music and effects alike; answers whether it is now muted. */
  toggleMute() {
    this.muted = !this.muted;
    this.synthesiser?.setMuted(this.muted);
    return this.muted;
  }

  /** Hands the sequencer's next look-ahead window to the synthesiser; the timer calls it every 25 ms. */
  pump() {
    const now = this.context.currentTime;
    for (const event of this.sequencer.take(now + LOOK_AHEAD)) this.synthesiser.playEvent(event);
    this.synthesiser.prune(now);
  }

  command(change) {
    const time = this.context.currentTime + START_DELAY;
    this.synthesiser.silence(change(time), time);
    this.pump();
  }
}

/** The game's one audio player, shared by `main.js` and every screen that makes a sound. */
export const audio = new AudioPlayer();
