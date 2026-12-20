/** The first pass's eight bars, then the soft eight it loops on under the credits. */
export const GATES_OF_PEARL_CHORDS = Object.freeze([
  "F", "C", "Dm", "Bb", "F", "Bb", "C", "F",
  "F", "Am", "Bb", "C", "Dm", "Bb", "C", "F",
]);

/** The bar the song loops from: the soft half, without its lead or drums. */
export const SOFT_FROM_BAR = 9;

const LEAD = [
  "C5:2 F5:4 G5:4",
  "A5:2. G5:4",
  "F5:4 E5:4 D5:4 F5:4",
  "D5:2 C5:4 A#4:4",
  "C5:4 F5:4 A5:4 C6:4",
  "A#5:2 A5:4 G5:4",
  "G5:4. A5:8 G5:4 E5:4",
  "F5:1",
  ...Array(8).fill("r:1"),
];

const ECHO = [
  "A4:1", "G4:1", "A4:1", "F4:1", "A4:1", "F4:1", "E4:1", "A4:1",
  "C5:2 A4:2", "C5:2 E5:2", "D5:2 F5:2", "E5:2 G5:2", "F5:2 D5:2", "D5:2 A#4:2", "G4:2 E5:2", "F5:1",
];

const CHORD_TONES = {
  F: ["F4", "A4", "C5", "F5"],
  C: ["C4", "E4", "G4", "C5"],
  Dm: ["D4", "F4", "A4", "D5"],
  Bb: ["A#3", "D4", "F4", "A#4"],
  Am: ["A3", "C4", "E4", "A4"],
};
/** A bar of the chord climbing in sixteenths, four times over. */
const climbing = (chord) => Array(4).fill(CHORD_TONES[chord].map((pitch) => `${pitch}:16`).join(" ")).join(" ");
/** A bar of the chord rising and falling in eighths, for the soft half. */
const swaying = (chord) => {
  const [low, third, fifth, top] = CHORD_TONES[chord];
  return [low, third, fifth, top, fifth, third, low, third].map((pitch) => `${pitch}:8`).join(" ");
};

const ROOTS = { F: ["F2", "C3"], C: ["C2", "G2"], Dm: ["D2", "A2"], Bb: ["A#1", "F2"], Am: ["A1", "E2"] };

/**
 * The ending theme (BR10.3): an original, slow and luminous piece in F major at 84 bpm. Arpeggios
 * climb under a singing lead for eight bars; the song then loops softly on eight more of swaying
 * arpeggios, held notes and bass alone, under the credits.
 */
export const theGatesOfPearl = {
  title: "The Gates of Pearl", tempo: 84, loopFromBar: SOFT_FROM_BAR,
  channels: {
    lead: { wave: "pulse25", notes: LEAD.join("  ") },
    echo: { wave: "pulse12", notes: ECHO.join("  ") },
    arpeggio: {
      wave: "pulse12",
      notes: GATES_OF_PEARL_CHORDS.map((chord, bar) => (bar < SOFT_FROM_BAR - 1 ? climbing(chord) : swaying(chord))).join("  "),
    },
    bass: {
      wave: "triangle",
      notes: GATES_OF_PEARL_CHORDS.map((chord, bar) => (bar < SOFT_FROM_BAR - 1
        ? `${ROOTS[chord][0]}:2 ${ROOTS[chord][1]}:2`
        : `${ROOTS[chord][0]}:1`)).join("  "),
    },
    drums: { wave: "noise", notes: [...Array(7).fill("k:2 h:4 h:4"), "k:2 s:4 s:4", ...Array(8).fill("r:1")].join("  ") },
  },
};
