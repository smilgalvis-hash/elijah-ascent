/** One bar of a chord's notes played as sixteenths: the four-note figure, four times. */
const arpeggio = (figure) => Array(4).fill(figure).join(" ");
/** One bar of syncopated stabs on one pitch. */
const stabs = (pitch) => `${pitch}:8 r:8 ${pitch}:8 r:16 ${pitch}:16 r:8 ${pitch}:8 r:4`;
/** One bar of eighth-note octaves pumping under a chord. */
const octaves = (low, high) => Array(4).fill(`${low}:8 ${high}:8`).join(" ");

const DRIVE = "k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8";

/**
 * The battle theme every angel is fought to (BR6.6): an original, urgent piece in D minor at
 * 168 bpm on six channels, looping every eight bars over Dm, Dm, B♭, C, Dm, Gm, A, A.
 */
export const beforeTheThrone = {
  title: "Before the Throne", tempo: 168, loopFromBar: 1,
  channels: {
    lead: {
      wave: "pulse25",
      notes: [
        "D5:8 D5:16 E5:16 F5:8 A5:8 G5:8 F5:8 E5:8 C5:8",
        "D5:4 A4:8 D5:8 F5:4 E5:4",
        "F5:8 F5:16 G5:16 A#5:8 A5:8 G5:8 F5:8 D5:8 F5:8",
        "E5:4. C5:8 G5:4 E5:4",
        "A5:8 A5:16 G5:16 F5:8 E5:8 F5:8 A5:8 D6:8 A5:8",
        "A#5:4 A5:8 G5:8 D5:4 G5:4",
        "C#6:8 A5:8 E5:8 A5:8 C#6:8 E6:8 D6:8 C#6:8",
        "A5:2 E5:4 C#5:4",
      ].join("  "),
    },
    counter: {
      wave: "pulse12",
      notes: "A4:2 F4:2  A4:2 D5:2  A#4:2 F4:2  G4:2 C5:2  A4:2 F4:2  G4:2 A#4:2  A4:2 C#5:2  E5:2 A4:2",
    },
    harmony: {
      wave: "pulse50",
      notes: ["F4", "F4", "D4", "E4", "F4", "A#3", "C#4", "E4"].map(stabs).join("  "),
    },
    arpeggio: {
      wave: "sawtooth",
      notes: [
        "D4:16 F4:16 A4:16 F4:16", "D4:16 F4:16 A4:16 F4:16", "A#3:16 D4:16 F4:16 D4:16", "C4:16 E4:16 G4:16 E4:16",
        "D4:16 F4:16 A4:16 F4:16", "G3:16 A#3:16 D4:16 A#3:16", "A3:16 C#4:16 E4:16 C#4:16", "A3:16 C#4:16 E4:16 C#4:16",
      ].map(arpeggio).join("  "),
    },
    bass: {
      wave: "triangle",
      notes: [
        octaves("D2", "D3"), octaves("D2", "D3"), octaves("A#1", "A#2"), octaves("C2", "C3"),
        octaves("D2", "D3"), octaves("G1", "G2"), octaves("A1", "A2"), octaves("A1", "A2"),
      ].join("  "),
    },
    drums: {
      wave: "noise",
      notes: [...Array(7).fill(DRIVE), "k:8 h:8 s:8 h:8 s:16 s:16 s:16 s:16 s:8 s:8"].join("  "),
    },
  },
};
