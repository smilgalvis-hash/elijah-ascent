// The four jingles of BR2.8, original compositions. Each plays once, then hands the music back.

/** Two bars of rising fanfare as a stage begins. */
export const stageStartJingle = {
  title: "Stage Start", tempo: 150,
  channels: {
    lead: { wave: "pulse25", notes: "G4:8 C5:8 E5:8 G5:8 E5:8 G5:8 C6:4  C6:2. r:4" },
    harmony: { wave: "pulse50", notes: "E4:8 G4:8 C5:8 E5:8 C5:8 E5:8 G5:4  G5:2. r:4" },
    bass: { wave: "triangle", notes: "C3:4 G3:4 E3:4 C3:4  C3:2. r:4" },
    drums: { wave: "noise", notes: "k:8 h:8 s:8 h:8 k:8 s:8 s:16 s:16 s:8  k:2. r:4" },
  },
};

/** One falling bar when Elijah falls. */
export const deathJingle = {
  title: "Death", tempo: 120,
  channels: {
    lead: { wave: "pulse25", notes: "B4:16 A#4:16 A4:16 G#4:16 G4:8 F4:8 D4:4 B3:4" },
    bass: { wave: "triangle", notes: "G3:4 F3:4 D3:4 B2:4" },
    drums: { wave: "noise", notes: "s:4 r:4 r:4 k:4" },
  },
};

/** Four rising bars as an angel's power passes to Elijah. */
export const powerReceivedJingle = {
  title: "Power Received", tempo: 132,
  channels: {
    lead: {
      wave: "pulse12",
      notes: "C4:8 E4:8 G4:8 C5:8 E4:8 G4:8 C5:8 E5:8  D4:8 F4:8 A4:8 D5:8 F4:8 A4:8 D5:8 F5:8  "
        + "E4:8 G4:8 B4:8 E5:8 G4:8 B4:8 E5:8 G5:8  C6:1",
    },
    harmony: { wave: "pulse50", notes: "E4:1 F4:1 G4:1 E5:1" },
    bass: { wave: "triangle", notes: "C3:1 D3:1 E3:1 C4:1" },
    drums: {
      wave: "noise",
      notes: "k:4 h:4 s:4 h:4  k:4 h:4 s:4 h:4  k:4 h:4 s:4 h:4  s:16 s:16 s:16 s:16 s:16 s:16 s:16 s:16 k:2",
    },
  },
};

/** Two triumphant bars when an angel is overcome. */
export const angelDefeatedJingle = {
  title: "Angel Defeated", tempo: 140,
  channels: {
    lead: { wave: "pulse25", notes: "G4:8 G4:8 G4:8 C5:4 G4:8 C5:8 E5:8  G5:2. r:4" },
    harmony: { wave: "pulse50", notes: "E4:8 E4:8 E4:8 G4:4 E4:8 G4:8 C5:8  E5:2. r:4" },
    bass: { wave: "triangle", notes: "C3:4 G2:4 C3:4 E3:4  C3:2. r:4" },
    drums: { wave: "noise", notes: "k:8 k:8 k:8 s:4 h:8 s:8 s:8  k:2. r:4" },
  },
};
