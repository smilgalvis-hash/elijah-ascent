/** Each channel's bars, eight for the opening section and eight for the lifting one. */
const LEAD = [
  "G4:8 B4:8 D5:8 B4:8 G5:4 D5:4",
  "E5:8 D5:8 C5:8 E5:8 G5:4. E5:8",
  "D5:8 B4:8 G4:8 B4:8 D5:4 G5:4",
  "F#5:8 E5:8 D5:8 C5:8 A4:2",
  "B4:8 E5:8 G5:8 E5:8 B5:4 G5:4",
  "A5:8 G5:8 E5:8 C5:8 E5:4 G5:4",
  "F#5:8 A5:8 F#5:8 D5:8 E5:8 F#5:8 A5:4",
  "G5:4 D5:8 B4:8 G4:2",
  "E5:8 G5:8 C6:8 G5:8 E5:4 G5:4",
  "F#5:8 A5:8 D6:8 A5:8 F#5:4 A5:4",
  "B5:8 A5:8 F#5:8 D5:8 B4:4 D5:4",
  "E5:8 G5:8 B5:8 G5:8 E5:2",
  "C6:4 B5:8 A5:8 G5:4 E5:4",
  "D6:4 C6:8 B5:8 A5:4 F#5:4",
  "E5:8 G5:8 C6:8 A5:8 F#5:8 A5:8 D6:8 C6:8",
  "B5:4 G5:8 D5:8 G5:4 r:4",
];

const COUNTER = [
  "B4:2 D5:2", "C5:2 E5:2", "B4:2 G4:2", "A4:2 F#4:2", "G4:2 B4:2", "E4:2 G4:2", "A4:2 C5:2", "B4:2 D5:2",
  "G4:2 C5:2", "A4:2 D5:2", "F#4:2 B4:2", "G4:2 B4:2", "E4:2 G4:2", "F#4:2 A4:2", "C5:2 A4:2", "D5:2 B4:2",
];

/** A walking bass, each bar stepping into the next bar's root, the last back into the first. */
const BASS = [
  "G2:4 B2:4 D3:4 B2:4", "C3:4 G2:4 E2:4 F#2:4", "G2:4 D3:4 B2:4 C3:4", "D3:4 A2:4 F#2:4 D2:4",
  "E2:4 F#2:4 G2:4 B2:4", "C3:4 B2:4 A2:4 C3:4", "D3:4 F#2:4 A2:4 F#2:4", "G2:4 D2:4 G2:4 B2:4",
  "C3:4 E3:4 G2:4 C3:4", "D3:4 A2:4 F#2:4 A2:4", "B2:4 D3:4 F#2:4 D2:4", "E2:4 G2:4 B2:4 D3:4",
  "C3:4 G2:4 A2:4 C3:4", "D3:4 C3:4 B2:4 G2:4", "A2:4 C3:4 D3:4 F#2:4", "G2:4 B2:4 D3:4 F#2:4",
];

const SKIP = "k:8 h:8 s:8 h:8 k:8 h:8 s:8 h:16 h:16";
const FILL = "k:8 h:8 s:8 h:8 k:8 s:16 s:16 s:8 s:8";

/**
 * The Garden Gate's stage song: an original, bright and bouncy tune in G major at 140 bpm. A
 * flute-like lead with echo over a counter-melody, a walking bass and light drums, sixteen bars that
 * lift into a higher second half and loop from the first.
 */
export const theGardenGate = {
  title: "The Garden Gate", tempo: 140, loopFromBar: 1,
  channels: {
    lead: { wave: "pulse25", notes: LEAD.join("  ") },
    counter: { wave: "pulse12", notes: COUNTER.join("  ") },
    bass: { wave: "triangle", notes: BASS.join("  ") },
    drums: { wave: "noise", notes: [...Array(7).fill(SKIP), FILL, ...Array(7).fill(SKIP), FILL].join("  ") },
  },
};
