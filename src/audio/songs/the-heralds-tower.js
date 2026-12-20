/** The pitch classes of E-flat major, written with sharps as the note parser reads them. */
export const E_FLAT_MAJOR = Object.freeze(["D#", "F", "G", "G#", "A#", "C", "D"]);
/** F major, a step up: where the last four bars go. */
export const F_MAJOR = Object.freeze(["F", "G", "A", "A#", "C", "D", "E"]);

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOTE = /^([A-G]#?)([0-8])(:.+)$/;

const midiOf = (name, octave) => 12 * (octave + 1) + LETTERS[name[0]] + (name.length > 1 ? 1 : 0);

/**
 * The harmony a diatonic third below each note of a line, in `scale`: every note moves down two
 * steps of the scale and keeps its length; rests and ties stay as they are.
 */
export function thirdBelow(line, scale) {
  return line.split(/\s+/).filter(Boolean).map((token) => {
    const note = NOTE.exec(token);
    if (!note) return token;
    const [, name, octave, rest] = note;
    let midi = midiOf(name, Number(octave));
    for (let steps = 0; steps < 2;) {
      midi -= 1;
      if (scale.includes(NAMES[midi % 12])) steps += 1;
    }
    return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}${rest}`;
  }).join(" ");
}

/** Bars 1–12 of the lead, in E-flat. */
const LEAD_E_FLAT = [
  "A#4:8. A#4:16 D#5:4 G5:4 A#5:4",
  "G#5:8 G5:8 F5:4 D5:2",
  "G5:8. G5:16 C6:4 A#5:8 G#5:8 G5:4",
  "G#5:4 F5:8 G#5:8 A#5:2",
  "D#5:8. D#5:16 G5:4 A#5:4 D#6:4",
  "C6:4 A#5:8 G#5:8 G#5:4 C6:4",
  "A#5:4. G#5:8 G5:4 F5:4",
  "D#5:2 r:4 A#4:8 A#4:8",
  "C5:8. C5:16 D#5:4 G5:4 C6:4",
  "C6:8 A#5:8 G#5:8 G5:8 G#5:4 C6:4",
  "A#5:8. G#5:16 G5:8 F5:8 G#5:4 F5:4",
  "D5:4 F5:4 A#5:4 D6:4",
];
/** Bars 13–16, the same fanfare a step higher, in F. */
const LEAD_F = [
  "C5:8. C5:16 F5:4 A5:4 C6:4",
  "A#5:8 A5:8 G5:4 E5:2",
  "A5:8. A5:16 D6:4 C6:8 A#5:8 A5:4",
  "A#5:4 G5:8 A#5:8 C6:2",
];

/** One bar of marching bass: root and fifth on the beat, or two chords of two beats each. */
const march = (root, fifth) => `${root}:4 ${fifth}:4 ${root}:4 ${fifth}:4`;
const split = (first, firstFifth, second, secondFifth) => `${first}:4 ${firstFifth}:4 ${second}:4 ${secondFifth}:4`;

const STEP = "k:4 s:8 s:16 s:16 k:4 s:4";
const ROLL = "k:4 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:4";

/**
 * Gabriel's stage song: an original, heroic fanfare in E-flat major at 132 bpm. A bright `pulse50`
 * lead sings over `pulse25` harmonies a third beneath it, a marching `triangle` bass and snare rolls
 * every fourth bar. Its 16-bar loop climbs a step, into F, for the last four bars, as the tower does.
 */
export const theHeraldsTower = {
  title: "The Herald's Tower", tempo: 132, loopFromBar: 1,
  channels: {
    lead: { wave: "pulse50", notes: [...LEAD_E_FLAT, ...LEAD_F].join("  ") },
    harmony: {
      wave: "pulse25",
      notes: [...LEAD_E_FLAT.map((bar) => thirdBelow(bar, E_FLAT_MAJOR)), ...LEAD_F.map((bar) => thirdBelow(bar, F_MAJOR))].join("  "),
    },
    bass: {
      wave: "triangle",
      notes: [
        march("D#2", "A#1"), march("A#1", "F2"), march("C2", "G2"), split("G#1", "D#2", "A#1", "F2"),
        march("D#2", "A#1"), march("G#1", "D#2"), march("A#1", "F2"), march("D#2", "A#1"),
        march("C2", "G2"), march("G#1", "D#2"), march("F2", "C2"), march("A#1", "F2"),
        march("F2", "C2"), march("C2", "G2"), march("D2", "A1"), split("A#1", "F2", "C2", "G2"),
      ].join("  "),
    },
    drums: {
      wave: "noise",
      notes: Array.from({ length: 16 }, (_, bar) => (bar % 4 === 3 ? ROLL : STEP)).join("  "),
    },
  },
};
