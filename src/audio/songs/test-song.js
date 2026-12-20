/**
 * A four-bar original tune that loops from its first bar: the sequencer's fixture and the music the
 * placeholder title plays until the real title song exists.
 */
export const testSong = {
  title: "Test Song", tempo: 120, loopFromBar: 1,
  channels: {
    lead: {
      wave: "pulse25",
      notes: "C5:8 E5:8 G5:8 E5:8 C5:4 G4:4  A4:8 C5:8 E5:8 C5:8 A4:2  "
        + "F4:8 A4:8 C5:8 A4:8 G4:4. E4:8  D4:8 E4:8 F4:8 D4:8 C4:2",
    },
    harmony: { wave: "sawtooth", notes: "E4:2 G4:2  C4:2 E4:2  A3:2 C4:2  B3:2 G3:2" },
    bass: {
      wave: "triangle",
      notes: "C3:4 G2:4 C3:4 G2:4  A2:4 E2:4 A2:4 E2:4  F2:4 C3:4 F2:4 C3:4  G2:4 D3:4 G2:4 B2:4",
    },
    drums: {
      wave: "noise",
      notes: "k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8  k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8  "
        + "k:8 h:8 s:8 h:8 k:8 k:8 s:8 h:8  k:8 h:8 s:8 h:8 k:8 s:16 s:16 s:8 s:8",
    },
  },
};
