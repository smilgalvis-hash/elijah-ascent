/*
 * The three powers drawn as C3 sheets, and each weapon's menu icon. The sonic wave is tall enough
 * that its rows are computed from its curve rather than typed.
 */

/** A wind spiral of the Whirlwind's ring, in two turns. */
export const spiralSheet = {
  name: "whirlwind-spiral",
  palette: ["transparent", "#4890d0", "#a0d8ff", "#ffffff"],
  frameWidth: 8,
  frameHeight: 8,
  frames: {
    "spin-1": ["..1111..", ".12222..", "12.3321.", "12.3..21", "12..3.21", ".123.21.", "..2221..", "..111..."],
    "spin-2": ["...111..", "..1222..", ".12.3.21", "12.3..21", "12..3.21", ".1233.21", "..22221.", "..1111.."],
  },
};

/** The Living Coal in flight, and the two flickers of the flames it bursts into. */
export const coalSheet = {
  name: "living-coal",
  palette: ["transparent", "#4c0c10", "#c03010", "#f89030", "#ffd860", "#fff6c0"],
  frameWidth: 8,
  frameHeight: 8,
  frames: {
    coal: ["........", "..1111..", ".123321.", ".134431.", ".134531.", ".123321.", "..1111..", "........"],
    "flame-1": ["...3....", "..343...", "..3443..", ".34543..", ".24553..", ".23443..", "..2332..", "...22..."],
    "flame-2": ["....3...", "...343..", "..3443..", ".34543..", ".35542..", ".34432..", "..2332..", "...22..."],
  },
};

const WAVE_HEIGHT = 64;

/** One row of the wave: a crescent bulging forward at its middle, bright at its front edge. */
function waveRow(row) {
  const fromMiddle = (row + 0.5 - WAVE_HEIGHT / 2) / (WAVE_HEIGHT / 2);
  const bulge = Math.round(8 * (1 - fromMiddle * fromMiddle));
  const pixels = Array(16).fill(".");
  ["1", "2", "2", "3", "4", "4"].forEach((character, offset) => {
    const column = bulge + 2 + offset;
    if (column < 16) pixels[column] = character;
  });
  if (row % 6 === 0 && bulge > 1) pixels[bulge - 1] = "2";
  return pixels.join("");
}

/** The Trumpet Call's tall sonic wave, travelling right; drawn flipped to travel left. */
export const waveSheet = {
  name: "trumpet-wave",
  palette: ["transparent", "#b08020", "#f2c440", "#fff6a8", "#ffffff"],
  frameWidth: 16,
  frameHeight: WAVE_HEIGHT,
  frames: { wave: Array.from({ length: WAVE_HEIGHT }, (_, row) => waveRow(row)) },
};

/** The golden horn of light Elijah lifts as he sounds the Trumpet Call, mouthpiece at its left. */
export const hornSheet = {
  name: "trumpet-horn",
  palette: ["transparent", "#b08020", "#f2c440", "#fff6a8"],
  frameWidth: 12,
  frameHeight: 8,
  frames: {
    horn: ["..........11", "........1122", "......112233", "1111112233.3", "1222222233.3", "......112233", "........1122", "..........11"],
  },
};

/** Each weapon's icon in the pause menu, by weapon id. */
export const iconSheet = {
  name: "weapon-icons",
  palette: [
    "transparent", "#2a1830", "#f2c440", "#fff6a8", "#4890d0", "#a0d8ff", "#c03010", "#f89030", "#ffd860", "#b08020",
  ],
  frameWidth: 8,
  frameHeight: 8,
  frames: {
    "light-bolt": ["........", "...22...", "..2332..", ".233332.", ".233332.", "..2332..", "...22...", "........"],
    whirlwind: ["..4444..", ".45555..", "45.5554.", "45.5..54", "45..5.54", ".455.54.", "..5554..", "..444..."],
    "living-coal": ["...7....", "..787...", "..7887..", ".78887..", ".67887..", ".66886..", "..6666..", "...66..."],
    "trumpet-call": [".......9", "......92", "....9922", "99992223", "92222223", "....9922", "......92", ".......9"],
  },
};
