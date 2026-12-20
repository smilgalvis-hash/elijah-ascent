/** The twelve bars' chords: A minor throughout, turning to C major in the last bar. */
export const THREE_TRIALS_CHORDS = Object.freeze(["Am", "Am", "F", "G", "Am", "Dm", "E", "E", "F", "Em", "G", "C"]);

const LEAD = [
  "E5:2 A4:4 C5:4",
  "B4:4. A4:8 E4:2",
  "F4:4 A4:4 C5:4 F5:4",
  "E5:4. D5:8 B4:2",
  "C5:4 E5:4 A5:4. G5:8",
  "F5:2 E5:4 D5:4",
  "E5:4 D5:8 C5:8 B4:4 G#4:4",
  "B4:2. r:4",
  "A4:4 C5:4 F5:4 E5:8 D5:8",
  "G5:4 E5:4 B4:4. C5:8",
  "D5:4 F5:4 G5:4 B4:4",
  "E5:4 G5:4 C6:2",
];

/** Each chord rolled up and back down in eighths. */
const ROLLS = {
  Am: "A3 C4 E4 A4 E4 C4 A3 C4",
  F: "F3 A3 C4 F4 C4 A3 F3 A3",
  G: "G3 B3 D4 G4 D4 B3 G3 B3",
  Dm: "D3 F3 A3 D4 A3 F3 D3 F3",
  E: "E3 G#3 B3 E4 B3 G#3 E3 G#3",
  Em: "E3 G3 B3 E4 B3 G3 E3 G3",
  C: "C4 E4 G4 C5 G4 E4 C4 E4",
};
const roll = (chord) => ROLLS[chord].split(" ").map((pitch) => `${pitch}:8`).join(" ");

const ROOTS = { Am: ["A2", "E2"], F: ["F2", "C3"], G: ["G2", "D3"], Dm: ["D2", "A2"], E: ["E2", "B2"], Em: ["E2", "B2"], C: ["C3", "C2"] };
const bass = (chord) => `${ROOTS[chord][0]}:2 ${ROOTS[chord][1]}:2`;

const PULSE = "k:8 h:8 h:8 k:8 s:4 h:8 h:8";

/**
 * The stage select theme (BR10.3): an original, contemplative piece in A minor at 112 bpm, a slow
 * lead over chords rolling in eighths, that resolves to C major in its twelfth bar and loops.
 */
export const threeTrials = {
  title: "Three Trials", tempo: 112, loopFromBar: 1,
  channels: {
    lead: { wave: "pulse25", notes: LEAD.join("  ") },
    roll: { wave: "pulse12", notes: THREE_TRIALS_CHORDS.map(roll).join("  ") },
    bass: { wave: "triangle", notes: THREE_TRIALS_CHORDS.map(bass).join("  ") },
    drums: { wave: "noise", notes: [...Array(11).fill(PULSE), "k:4 h:4 k:2"].join("  ") },
  },
};
