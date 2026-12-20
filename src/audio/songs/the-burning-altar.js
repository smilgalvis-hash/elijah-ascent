/** The chord of each of the sixteen bars, by its root and its fifth. */
const CHORDS = [
  ["D4", "A4"], ["D4", "A4"], ["A#3", "F4"], ["C4", "G4"],
  ["D4", "A4"], ["G3", "D4"], ["A3", "E4"], ["A3", "E4"],
  ["A#3", "F4"], ["C4", "G4"], ["D4", "A4"], ["D4", "A4"],
  ["G3", "D4"], ["A3", "E4"], ["D4", "A4"], ["A3", "E4"],
];
/** Bars 9 to 12: the half-time bridge, where everything moves at half the pace. */
const BRIDGE = new Set([8, 9, 10, 11]);
/** Bars that end on a drum fill into the next phrase. */
const FILLS = new Set([7, 15]);

const lowered = (pitch, octaves) => pitch.replace(/\d/, (octave) => String(Number(octave) - octaves));

/** One bar of one note of a power chord: driving eighths, or two held halves in the bridge. */
const chug = (pitch, bar) => (BRIDGE.has(bar) ? `${pitch}:2 ${pitch}:2` : `${pitch}:8 ${pitch}:8 r:8 ${pitch}:8 ${pitch}:8 r:8 ${pitch}:8 ${pitch}:8`);

/** One bar of the bass pumping between a root and its octave, in quarters through the bridge. */
const pump = (root, bar) => {
  const low = lowered(root, 2);
  const high = lowered(root, 1);
  return BRIDGE.has(bar) ? Array(2).fill(`${low}:4 ${high}:4`).join(" ") : Array(4).fill(`${low}:8 ${high}:8`).join(" ");
};

const DRIVE = "k:8 h:8 s:8 k:8 k:8 h:8 s:8 h:8";
const HALF_TIME = "k:4 h:4 s:4 h:4";
const FILL = "k:8 s:8 s:8 s:8 s:16 s:16 s:16 s:16 s:8 s:8";
const drumBar = (bar) => (FILLS.has(bar) ? FILL : BRIDGE.has(bar) ? HALF_TIME : DRIVE);

/**
 * Seraphiel's stage song (FR13): an original, driving theme in D minor at 156 bpm — a sawtooth lead
 * over pulse50 power chords, a pumping octave triangle bass and heavy drums — looping every sixteen
 * bars, with a half-time bridge in bars 9 to 12.
 */
export const theBurningAltar = {
  title: "The Burning Altar", tempo: 156, loopFromBar: 1,
  channels: {
    lead: {
      wave: "sawtooth",
      notes: [
        "D5:8 D5:8 A4:8 D5:8 F5:4 E5:8 D5:8",
        "A5:4. G5:8 F5:8 E5:8 D5:4",
        "A#4:8 A#4:8 F5:8 A#4:8 D5:4 C5:8 A#4:8",
        "C5:4. D5:8 E5:8 G5:8 E5:4",
        "F5:8 E5:8 D5:8 F5:8 A5:4 A5:8 G5:8",
        "A#5:4. A5:8 G5:8 F5:8 D5:4",
        "E5:8 C#5:8 E5:8 A5:8 G5:8 F5:8 E5:8 C#5:8",
        "A4:2 r:4 A4:8 C#5:8",
        "D5:2 F5:2",
        "E5:2. G5:4",
        "A5:1",
        "A5:2 G5:4 F5:4",
        "G5:8 F5:8 D5:8 G5:8 A#5:4 A5:8 G5:8",
        "A5:4. G5:8 F5:8 E5:8 C#5:4",
        "D5:8 F5:8 A5:8 D6:8 C6:8 A5:8 F5:8 E5:8",
        "C#5:4 E5:4 A5:4 C#6:4",
      ].join("  "),
    },
    root: { wave: "pulse50", notes: CHORDS.map(([root], bar) => chug(root, bar)).join("  ") },
    fifth: { wave: "pulse50", notes: CHORDS.map(([, fifth], bar) => chug(fifth, bar)).join("  ") },
    bass: { wave: "triangle", notes: CHORDS.map(([root], bar) => pump(root, bar)).join("  ") },
    drums: { wave: "noise", notes: CHORDS.map((_, bar) => drumBar(bar)).join("  ") },
  },
};
