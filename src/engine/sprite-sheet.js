const PALETTE_CHARACTERS = "0123456789abcdef";

/** The palette index a pixel character names: "." is transparent, "1"–"f" index the palette; -1 for none. */
export function paletteIndex(character) {
  if (character === ".") return 0;
  return character.length === 1 ? PALETTE_CHARACTERS.indexOf(character) : -1;
}

/** The frame names of a sheet in declaration order, which is how a tileset's tiles are numbered. */
export function frameNames(sheet) {
  return Object.keys(sheet.frames);
}

/**
 * Refuses a malformed C3 sheet before it is drawn, naming the sheet, frame and row at fault, so art
 * typed as data fails loudly rather than rendering skewed or with stray colours.
 */
export function validateSheet(sheet, name = sheet.name ?? "unnamed sheet") {
  const { palette, frameWidth, frameHeight, frames } = sheet;
  for (const [frameName, rows] of Object.entries(frames)) {
    const where = (row) => `Sprite sheet "${name}", frame "${frameName}", row ${row}`;
    if (rows.length !== frameHeight) {
      throw new Error(`${where(Math.min(rows.length, frameHeight) + 1)}: the frame has ${rows.length} rows, not ${frameHeight}`);
    }
    rows.forEach((row, rowIndex) => {
      if (row.length !== frameWidth) {
        throw new Error(`${where(rowIndex + 1)}: ${row.length} pixels wide, not ${frameWidth}`);
      }
      for (const character of row) {
        const index = paletteIndex(character);
        if (index < 0 || index >= palette.length) {
          throw new Error(`${where(rowIndex + 1)}: pixel "${character}" is outside the palette of ${palette.length}`);
        }
      }
    });
  }
}
