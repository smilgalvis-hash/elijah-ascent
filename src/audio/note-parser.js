/** The sequencer's resolution: a sixteenth note is 12 ticks and a dotted one 18, both whole. */
export const TICKS_PER_BEAT = 48;

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOTE = /^([A-G])(#?)([0-8]):(1|2|4|8|16)(\.?)(~?)$/;
const OTHER = /^([rksh]):(1|2|4|8|16)(\.?)$/;

/** Converts a span of ticks to seconds at a tempo, rounding once so whole ratios stay exact. */
export function ticksToSeconds(ticks, tempo) {
  return (ticks * 60) / (tempo * TICKS_PER_BEAT);
}

const ticksOf = (denominator, dot) => {
  const ticks = (4 * TICKS_PER_BEAT) / Number(denominator);
  return dot ? ticks * 1.5 : ticks;
};

/**
 * Reads one channel of a C4 song — `C4:8`, dotted `C#4:4.`, rest `r:4`, drums `k`, `s` and `h`, and
 * `~` tying a note into the next of the same pitch — into timed events.
 *
 * Each event carries its length in whole ticks and in seconds at `tempo` (120 by default). A token
 * it cannot read is an error naming the song, the channel and the token, so a typo in a tune is
 * found where it was written.
 */
export function parseNotes(text, { tempo = 120, song = "unnamed song", channel = "unnamed channel" } = {}) {
  const failure = (token, reason) => new Error(`Song "${song}", channel "${channel}": ${reason} "${token}"`);
  const events = [];
  let tiedFrom = null;
  for (const token of text.split(/\s+/).filter(Boolean)) {
    const note = NOTE.exec(token);
    const other = note ? null : OTHER.exec(token);
    if (!note && !other) throw failure(token, "cannot read token");
    let event;
    if (note) {
      const [, letter, sharp, octave, denominator, dot, tie] = note;
      const pitch = `${letter}${sharp}${octave}`;
      const midi = 12 * (Number(octave) + 1) + SEMITONES[letter] + (sharp ? 1 : 0);
      event = { kind: "note", pitch, midi, ticks: ticksOf(denominator, dot), tied: tie === "~", token };
    } else {
      const [, symbol, denominator, dot] = other;
      event = symbol === "r"
        ? { kind: "rest", ticks: ticksOf(denominator, dot), token }
        : { kind: "drum", drum: symbol, ticks: ticksOf(denominator, dot), token };
    }
    if (tiedFrom) {
      if (event.kind !== "note" || event.midi !== tiedFrom.midi) {
        throw failure(tiedFrom.token, "a tie must lead into a note of the same pitch, at");
      }
      tiedFrom.ticks += event.ticks;
      tiedFrom.tied = event.tied;
      tiedFrom = event.tied ? tiedFrom : null;
      continue;
    }
    events.push(event);
    if (event.tied) tiedFrom = event;
  }
  if (tiedFrom) throw failure(tiedFrom.token, "a tie must lead into a note of the same pitch, at");
  return events.map(({ tied, token, ...event }) => ({ ...event, duration: ticksToSeconds(event.ticks, tempo) }));
}
