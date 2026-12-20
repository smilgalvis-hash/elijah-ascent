import { playNote, playDrum, playSweep } from "./voices.js";

const MUSIC_LEVEL = 0.5;
const EFFECTS_LEVEL = 0.6;
const ECHO_DELAY = 0.21;
const ECHO_FEEDBACK = 0.3;
const ECHO_LEVEL = 0.22;
const FADE = 0.008;

/**
 * The sound of the game on one AudioContext: music and effects mixed through one master gain that
 * mute closes, with a feedback echo warming the lead (BR2.1).
 *
 * It remembers the music it has scheduled so a song can be silenced mid-note when a jingle
 * interrupts it; effects are never silenced, so they never cut the music off (BR2.5).
 */
export class Synthesiser {
  constructor(context, { muted = false } = {}) {
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = muted ? 0 : 1;
    this.master.connect(context.destination);
    this.music = context.createGain();
    this.music.gain.value = MUSIC_LEVEL;
    this.music.connect(this.master);
    this.effects = context.createGain();
    this.effects.gain.value = EFFECTS_LEVEL;
    this.effects.connect(this.master);

    this.echo = context.createDelay(1);
    this.echo.delayTime.value = ECHO_DELAY;
    const feedback = context.createGain();
    feedback.gain.value = ECHO_FEEDBACK;
    const wet = context.createGain();
    wet.gain.value = ECHO_LEVEL;
    this.echo.connect(feedback).connect(this.echo);
    this.echo.connect(wet).connect(this.music);

    this.voices = [];
  }

  /** Schedules one music event from the sequencer, remembered under its group. */
  playEvent(event) {
    const lead = event.channel === "lead";
    const voice = event.kind === "drum"
      ? playDrum(this.context, this.music, event)
      : playNote(this.context, this.music, { ...event, vibrato: lead });
    if (lead) voice.gain.connect(this.echo);
    this.voices.push({ ...voice, group: event.group });
  }

  /** Fades out, from `time`, every remembered voice of these groups still sounding or yet to start. */
  silence(groups, time) {
    this.voices = this.voices.filter((voice) => {
      if (!groups.includes(voice.group) || voice.end <= time) return true;
      voice.gain.gain.cancelScheduledValues(time);
      voice.gain.gain.setTargetAtTime(0, time, FADE);
      for (const source of voice.sources) source.stop(time + FADE * 6);
      return false;
    });
  }

  /** Plays one effect's layers from now. */
  playEffect(layers) {
    const now = this.context.currentTime;
    return layers.map((layer) => playSweep(this.context, this.effects, layer, now));
  }

  setMuted(muted) {
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(muted ? 0 : 1, now, FADE);
  }

  /** Forgets voices that have finished. */
  prune(time) {
    this.voices = this.voices.filter((voice) => voice.end > time);
  }
}
