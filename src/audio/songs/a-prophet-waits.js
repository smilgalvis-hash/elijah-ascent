/** The lead, eight bars over C, Am, F, G, C, Am, F–G, C. */
const LEAD = [
  "E5:4 G5:8 E5:8 C5:4 D5:4",
  "E5:4. D5:8 C5:4 A4:4",
  "F5:4 A5:8 G5:8 F5:4 C5:4",
  "D5:4 E5:8 F5:8 G5:2",
  "G5:4 E5:8 G5:8 C6:4 G5:4",
  "A5:4 G5:8 E5:8 C5:4 E5:4",
  "F5:8 E5:8 D5:8 C5:8 D5:4 B4:4",
  "C5:2. r:4",
];

const HARMONY = ["G4:2 E4:2", "A4:2 E4:2", "A4:2 F4:2", "B4:2 D5:2", "G4:2 E4:2", "C5:2 A4:2", "A4:2 B4:2", "E4:2 G4:2"];

const BASS = [
  "C3:4 G3:4 E3:4 G3:4", "A2:4 E3:4 C3:4 E3:4", "F2:4 C3:4 A2:4 C3:4", "G2:4 D3:4 B2:4 D3:4",
  "C3:4 G3:4 E3:4 G3:4", "A2:4 E3:4 C3:4 E3:4", "F2:4 C3:4 G2:4 D3:4", "C3:4 G2:4 E2:4 G2:4",
];

const STEP = "k:4 h:8 h:8 s:4 h:8 h:8";
const LIFT = "k:4 h:8 h:8 s:8 s:16 s:16 s:8 s:8";

/**
 * The title theme (BR10.3): an original, short and hopeful tune in C major at 100 bpm, a lead over
 * held thirds, a stepping bass and light drums, looping every eight bars.
 */
export const aProphetWaits = {
  title: "A Prophet Waits", tempo: 100, loopFromBar: 1,
  channels: {
    lead: { wave: "pulse25", notes: LEAD.join("  ") },
    harmony: { wave: "pulse12", notes: HARMONY.join("  ") },
    bass: { wave: "triangle", notes: BASS.join("  ") },
    drums: { wave: "noise", notes: [...Array(7).fill(STEP), LIFT].join("  ") },
  },
};
