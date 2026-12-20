import { validateSheet, paletteIndex, frameNames } from "./sprite-sheet.js";
import { fontSheet, glyphFor } from "./pixel-font.js";

export const LOGICAL_WIDTH = 256;
export const LOGICAL_HEIGHT = 224;

/**
 * The largest whole multiple of 256×224 that fits the window, counted in device pixels so each game
 * pixel covers a whole number of them; never below 1.
 */
export function integerScale(viewportWidth, viewportHeight, devicePixelRatio = 1) {
  const fit = Math.min(
    (viewportWidth * devicePixelRatio) / LOGICAL_WIDTH,
    (viewportHeight * devicePixelRatio) / LOGICAL_HEIGHT,
  );
  return Math.max(1, Math.floor(fit));
}

/**
 * The C3 screen: a 256×224 logical canvas, scaled by integers only, on which every scene draws
 * palette sprites, tiles, rectangles and pixel-font text.
 */
export class Screen {
  constructor(canvas) {
    this.canvas = canvas;
    canvas.width = LOGICAL_WIDTH;
    canvas.height = LOGICAL_HEIGHT;
    this.context = canvas.getContext("2d");
    this.context.imageSmoothingEnabled = false;
    this.validatedSheets = new WeakSet();
    this.bitmaps = new WeakMap();
    this.textPalettes = new Map();
  }

  /** Sizes the canvas to the largest integer scale the window allows. */
  fitTo(window) {
    const ratio = window.devicePixelRatio || 1;
    const scale = integerScale(window.innerWidth, window.innerHeight, ratio);
    this.scale = scale;
    this.canvas.style.width = `${(LOGICAL_WIDTH * scale) / ratio}px`;
    this.canvas.style.height = `${(LOGICAL_HEIGHT * scale) / ratio}px`;
  }

  fillRectangle(x, y, width, height, colour) {
    this.context.fillStyle = colour;
    this.context.fillRect(Math.round(x), Math.round(y), width, height);
  }

  drawSprite(sheet, frameName, x, y, { flipped = false, palette = sheet.palette } = {}) {
    const bitmap = this.bitmapFor(sheet, frameName, palette);
    const left = Math.round(x);
    const top = Math.round(y);
    if (!flipped) {
      this.context.drawImage(bitmap, left, top);
      return;
    }
    this.context.save();
    this.context.translate(left + sheet.frameWidth, top);
    this.context.scale(-1, 1);
    this.context.drawImage(bitmap, 0, 0);
    this.context.restore();
  }

  /** Draws tile `index` of a tileset, its tiles numbered in the order their frames are declared. */
  drawTile(tileset, index, x, y) {
    this.drawSprite(tileset, frameNames(tileset)[index], x, y);
  }

  /** Draws text in the built-in 8×8 pixel font, one character per 8 pixels. */
  drawText(text, x, y, colour) {
    if (!this.textPalettes.has(colour)) this.textPalettes.set(colour, ["transparent", colour]);
    const palette = this.textPalettes.get(colour);
    [...String(text)].forEach((character, position) => {
      this.drawSprite(fontSheet, glyphFor(character), x + position * 8, y, { palette });
    });
  }

  /** The offscreen bitmap of one frame in one palette, painted on first use and kept. */
  bitmapFor(sheet, frameName, palette) {
    if (!this.validatedSheets.has(sheet)) {
      validateSheet(sheet);
      this.validatedSheets.add(sheet);
    }
    if (!this.bitmaps.has(sheet)) this.bitmaps.set(sheet, new Map());
    const byFrame = this.bitmaps.get(sheet);
    if (!byFrame.has(frameName)) byFrame.set(frameName, new WeakMap());
    const byPalette = byFrame.get(frameName);
    if (!byPalette.has(palette)) byPalette.set(palette, this.paint(sheet, frameName, palette));
    return byPalette.get(palette);
  }

  paint(sheet, frameName, palette) {
    const rows = sheet.frames[frameName];
    if (!rows) throw new Error(`Sprite sheet "${sheet.name ?? "unnamed sheet"}" has no frame "${frameName}"`);
    const bitmap = document.createElement("canvas");
    bitmap.width = sheet.frameWidth;
    bitmap.height = sheet.frameHeight;
    const context = bitmap.getContext("2d");
    rows.forEach((row, y) => {
      [...row].forEach((character, x) => {
        const colour = palette[paletteIndex(character)];
        if (!colour || colour === "transparent") return;
        context.fillStyle = colour;
        context.fillRect(x, y, 1, 1);
      });
    });
    return bitmap;
  }
}
