/*
 * The art of heaven's gates and the ending: the Gates of Pearl, the chariot of fire and its horses of
 * flame, the whirlwind, the clouds, and the bow the angels make. The chariot and horses are raster
 * shapes filled in fire's colours and outlined, so their outline always closes.
 */

/** Fire, darkest first: 1 the outline, 2–5 red through orange and gold to pale, 6 white-hot. */
const FIRE = ["transparent", "#5a0c08", "#c02818", "#f07020", "#f8c040", "#fff0a0", "#ffffff"];

/** A blank raster to paint shapes into, `width` × `height` cells of "." */
function blank(width, height) {
  return Array.from({ length: height }, () => Array(width).fill("."));
}

function plot(cells, x, y, value) {
  const row = cells[Math.round(y)];
  if (row && Math.round(x) >= 0 && Math.round(x) < row.length) row[Math.round(x)] = value;
}

function ellipse(cells, cx, cy, rx, ry, value = "#") {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) plot(cells, x, y, value);
    }
  }
}

function line(cells, x0, y0, x1, y1, thickness = 1, value = "#") {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  for (let step = 0; step <= steps; step += 1) {
    const x = x0 + ((x1 - x0) * step) / steps;
    const y = y0 + ((y1 - y0) * step) / steps;
    for (let dx = 0; dx < thickness; dx += 1) plot(cells, x + dx, y, value);
  }
}

/** Shades every painted cell by its height in the frame, hottest at the top, and outlines the whole. */
function burn(cells, { hottest = 5, coolest = 2 } = {}) {
  const height = cells.length;
  const shades = hottest - coolest + 1;
  const painted = (x, y) => cells[y]?.[x] !== undefined && cells[y][x] !== "." && cells[y][x] !== "1";
  const result = cells.map((row, y) => row.map((cell) => {
    if (cell === ".") return ".";
    if (/[1-6]/.test(cell)) return cell;
    return String(hottest - Math.min(shades - 1, Math.floor((y / height) * shades)));
  }));
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < cells[y].length; x += 1) {
      if (result[y][x] !== ".") continue;
      if ([[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => painted(x + dx, y + dy))) result[y][x] = "1";
    }
  }
  return result.map((row) => row.join(""));
}

/** A horse of flame galloping right, legs at `stride` (0 gathered, 1 stretched), mane and tail at `flicker`. */
function horse(stride, flicker) {
  const cells = blank(32, 22);
  ellipse(cells, 14, 11, 7.5, 3.6);
  line(cells, 19, 10, 23, 4, 3);
  ellipse(cells, 25, 4, 3.4, 2.2);
  ellipse(cells, 28, 5.5, 1.8, 1.4);
  const reach = 3 * stride;
  line(cells, 19, 13, 21 + reach, 19, 2);
  line(cells, 17, 13, 18 + reach / 2, 19, 2);
  line(cells, 10, 13, 7 - reach, 19, 2);
  line(cells, 8, 13, 6 - reach / 2, 18, 2);
  for (let tongue = 0; tongue < 4; tongue += 1) {
    const length = 3 + ((tongue + flicker) % 3);
    line(cells, 20 + tongue, 6 - tongue, 17 + tongue - length, 3 - tongue, 1, "5");
  }
  for (let tongue = 0; tongue < 3; tongue += 1) {
    const length = 5 + ((tongue * 2 + flicker) % 4);
    line(cells, 7, 9 + tongue, 7 - length, 7 + tongue * 2 - flicker, 1, String(5 - tongue));
  }
  plot(cells, 26, 3, "6");
  return burn(cells);
}

/** The chariot of fire, open at the back, its wheel at `spin` and its flames at `flicker`. */
function chariot(spin, flicker) {
  const cells = blank(30, 28);
  for (let row = 10; row < 19; row += 1) line(cells, 3 + (row - 10) / 3, row, 26 - (row - 10) / 2, row);
  line(cells, 24, 10, 28, 6, 2);
  for (let tongue = 0; tongue < 6; tongue += 1) {
    const height = 3 + ((tongue * 3 + flicker) % 5);
    line(cells, 5 + tongue * 3.5, 10, 5 + tongue * 3.5 + (flicker % 2) - 1, 10 - height, 2, "5");
  }
  ellipse(cells, 13, 21, 6, 6);
  ellipse(cells, 13, 21, 3.5, 3.5, ".");
  for (let spoke = 0; spoke < 3; spoke += 1) {
    const angle = spin + (spoke * Math.PI) / 3;
    line(cells, 13 - 5 * Math.cos(angle), 21 - 5 * Math.sin(angle), 13 + 5 * Math.cos(angle), 21 + 5 * Math.sin(angle), 1, "3");
  }
  ellipse(cells, 13, 21, 1.2, 1.2, "6");
  return burn(cells);
}

/** The horses of flame, two strides and flickers. */
export const horseSheet = {
  name: "horse-of-flame",
  palette: FIRE,
  frameWidth: 32,
  frameHeight: 22,
  frames: { "gallop-1": horse(0, 0), "gallop-2": horse(1, 1), "gallop-3": horse(0.5, 2) },
  animations: { gallop: { frames: ["gallop-1", "gallop-3", "gallop-2", "gallop-3"], ticksPerFrame: 6, loop: true } },
};

/** The chariot of fire, its wheel turning and its flames flickering. */
export const chariotSheet = {
  name: "chariot-of-fire",
  palette: FIRE,
  frameWidth: 30,
  frameHeight: 28,
  frames: { "burn-1": chariot(0, 0), "burn-2": chariot(Math.PI / 6, 1), "burn-3": chariot(Math.PI / 3, 2) },
  animations: { burn: { frames: ["burn-1", "burn-2", "burn-3"], ticksPerFrame: 5, loop: true } },
};

/** The frame of a looping animation `steps` in. */
export function loopFrame(animation, steps) {
  return animation.frames[Math.floor(steps / animation.ticksPerFrame) % animation.frames.length];
}

/** The chariot with its two horses before it, the nearer horse a stride ahead; `x`, `y` is the chariot's top-left. */
export function drawChariot(screen, x, y, steps) {
  const gallop = horseSheet.animations.gallop;
  screen.drawSprite(horseSheet, loopFrame(gallop, steps + 6), x + 30, y - 2);
  screen.drawSprite(chariotSheet, loopFrame(chariotSheet.animations.burn, steps), x, y);
  screen.drawSprite(horseSheet, loopFrame(gallop, steps), x + 38, y + 2);
}

/** The width the chariot and its horses span. */
export const CHARIOT_WIDTH = 70;

/**
 * The whirlwind about a point: rings of wind turning faster as they rise, more of them as `strength`
 * grows from 0 to 1, the near side of each ring drawn brighter than the far.
 */
export function drawWhirlwind(screen, centreX, footY, steps, strength) {
  const rings = Math.round(9 * Math.max(0, Math.min(1, strength)));
  for (let ring = 0; ring < rings; ring += 1) {
    const y = footY - ring * 6;
    const radius = 8 + ring * 2.4;
    for (let dot = 0; dot < 7; dot += 1) {
      const angle = steps * (0.08 + ring * 0.012) + ring * 0.7 + (dot * Math.PI * 2) / 7;
      const near = Math.sin(angle) > 0;
      const x = centreX + Math.cos(angle) * radius;
      screen.fillRectangle(x, y + Math.sin(angle) * radius * 0.22, near ? 3 : 2, 1, near ? "#e8f4ff" : "#88b0d8");
    }
  }
}

/** A soft cloud of stacked puffs, `width` wide, its base at `y`. */
export function drawCloud(screen, x, y, width, colour = "#fff8f0", shade = "#e8d8e8") {
  screen.fillRectangle(x, y - 4, width, 4, shade);
  screen.fillRectangle(x + 4, y - 8, width - 8, 4, colour);
  screen.fillRectangle(x + width * 0.2, y - 12, width * 0.35, 4, colour);
  screen.fillRectangle(x + width * 0.5, y - 11, width * 0.3, 3, colour);
  screen.fillRectangle(x + 2, y - 5, width - 4, 1, colour);
}

/**
 * A copy of a sprite frame bowed towards the way it faces: above `waist` the body leans forward by up
 * to `lean` pixels and its head sinks by up to `sink`, the more the higher the row, as an angel bows.
 */
export function bowedFrame(rows, waist, lean, sink = Math.round(lean * 0.75)) {
  const blankRow = ".".repeat(rows[0].length);
  return rows.map((row, y) => {
    if (y >= waist) return row;
    const fromWaist = (waist - y) / waist;
    const source = Math.round(y - sink * fromWaist);
    const shift = Math.round(lean * fromWaist);
    const drawn = source < 0 ? blankRow : rows[source];
    return (".".repeat(shift) + drawn).slice(0, row.length);
  });
}

/** An angel's sheet with a `bow` frame added: its standing frame bowed from the waist. */
export function withBow(sheet, frameName, waist, lean) {
  return { ...sheet, name: `${sheet.name}-bowing`, frames: { ...sheet.frames, bow: bowedFrame(sheet.frames[frameName], waist, lean) } };
}

const PEARL = ["#fcf8f4", "#f0e8f0", "#e0d8ea", "#d0c8e0"];
const GOLD = "#e8b840";
const GOLD_SHADE = "#a87820";
const GOLD_LIGHT = "#fff0a8";
const LIGHT = "#fffbe0";

/**
 * The Gates of Pearl in a `width` × `height` box: a gold arch over two tall pearl doors, light at their
 * seam. `openness` from 0 to 1 swings the doors apart onto white light; `glow` from 0 to 1 widens the
 * seam's light.
 */
export function drawGates(screen, x, y, width, height, { openness = 0, glow = 0.5 } = {}) {
  const archHeight = Math.max(6, Math.round(width / 5));
  const inner = { x: x + 3, y: y + archHeight, width: width - 6, height: height - archHeight - 2 };
  screen.fillRectangle(x, y + archHeight, width, height - archHeight, GOLD_SHADE);
  const insetAt = (row) => Math.round(width / 2 - Math.sqrt(Math.max(0, 1 - ((archHeight - row) / archHeight) ** 2)) * (width / 2));
  for (let row = 0; row < archHeight; row += 1) screen.fillRectangle(x + insetAt(row), y + row, width - 2 * insetAt(row), 1, GOLD_SHADE);
  for (let row = 1; row < archHeight; row += 1) {
    const inset = Math.max(insetAt(row - 1), insetAt(row)) + 2;
    screen.fillRectangle(x + inset, y + row, width - 2 * inset, 1, row < archHeight / 3 ? GOLD_LIGHT : GOLD);
  }
  screen.fillRectangle(x + 1, y + archHeight, width - 2, 2, GOLD);
  screen.fillRectangle(x + 1, y + archHeight + 1, 2, height - archHeight - 2, GOLD);
  screen.fillRectangle(x + width - 3, y + archHeight + 1, 2, height - archHeight - 2, GOLD);
  screen.fillRectangle(x, y + height - 2, width, 2, GOLD);
  screen.fillRectangle(inner.x, inner.y, inner.width, inner.height, LIGHT);
  const doorWidth = Math.round((inner.width / 2) * (1 - Math.max(0, Math.min(1, openness))));
  for (const [left, side] of [[inner.x, 1], [inner.x + inner.width - doorWidth, -1]]) {
    if (doorWidth <= 0) continue;
    PEARL.forEach((colour, band) => {
      const bandWidth = Math.ceil(doorWidth / PEARL.length);
      const bandX = side === 1 ? left + band * bandWidth : left + doorWidth - (band + 1) * bandWidth;
      screen.fillRectangle(Math.max(left, bandX), inner.y, Math.min(bandWidth, doorWidth), inner.height, colour);
    });
    for (let stud = inner.y + 6; stud < inner.y + inner.height - 4; stud += Math.max(6, Math.round(inner.height / 6))) {
      screen.fillRectangle(left + Math.floor(doorWidth / 2) - 1, stud, 2, 2, GOLD);
    }
  }
  const seam = Math.max(1, Math.round(1 + glow * 3));
  const middle = inner.x + Math.floor(inner.width / 2);
  const gap = inner.width - 2 * doorWidth;
  screen.fillRectangle(middle - Math.floor((gap + seam) / 2), inner.y, gap + seam, inner.height, "#ffffff");
  screen.fillRectangle(middle - Math.floor((gap + seam + 4) / 2), inner.y, gap + seam + 4, inner.height, `rgba(255, 251, 224, ${0.3 + 0.4 * glow})`);
}
