const SKY = [["#f8c8a0", 0], ["#f9d0a6", 30], ["#fad8ac", 58], ["#fbe0b2", 84], ["#fde8b8", 108]];
const SUN = { x: 188, y: 92, radius: 22, colour: "#fff4d8", halo: "#fdecc4" };
const CLOUDS = [
  { x: 30, y: 34, width: 40 }, { x: 120, y: 22, width: 28 }, { x: 210, y: 46, width: 36 }, { x: 300, y: 30, width: 44 },
];
const HILLS = [
  { colour: "#cfe0a0", base: 132, height: 20, wavelength: 44, parallax: 0.15 },
  { colour: "#a8d860", base: 156, height: 18, wavelength: 30, parallax: 0.3 },
  { colour: "#5ea24a", base: 182, height: 16, wavelength: 22, parallax: 0.5 },
];

const wrap = (value, span) => ((value % span) + span) % span;

/**
 * The Garden Gate's sky: dawn from peach to pale gold, a low sun, slow clouds, and three layers of
 * green hills sliding at their own pace behind the garden.
 */
export const gardenBackdrop = {
  draw(screen, camera) {
    SKY.forEach(([colour, top], band) => {
      const bottom = SKY[band + 1]?.[1] ?? 224;
      screen.fillRectangle(0, top, 256, bottom - top, colour);
    });
    for (let row = -SUN.radius - 4; row <= SUN.radius + 4; row += 2) {
      const halo = Math.floor(Math.sqrt(Math.max(0, (SUN.radius + 4) ** 2 - row * row)));
      screen.fillRectangle(SUN.x - halo, SUN.y + row, 2 * halo, 2, SUN.halo);
      if (Math.abs(row) > SUN.radius) continue;
      const half = Math.floor(Math.sqrt(SUN.radius ** 2 - row * row));
      screen.fillRectangle(SUN.x - half, SUN.y + row, 2 * half, 2, SUN.colour);
    }
    for (const cloud of CLOUDS) {
      const x = wrap(cloud.x - camera.travelX * 0.08, 384) - 64;
      screen.fillRectangle(x, cloud.y, cloud.width, 4, "#fff6e4");
      screen.fillRectangle(x + 6, cloud.y - 3, cloud.width - 14, 3, "#fff6e4");
    }
    for (const hill of HILLS) {
      const shiftX = camera.travelX * hill.parallax;
      const shiftY = -camera.travelY * hill.parallax * 0.25;
      for (let x = 0; x < 256; x += 2) {
        const top = Math.round(hill.base + shiftY - hill.height * (0.5 + 0.5 * Math.sin((x + shiftX) / hill.wavelength)));
        screen.fillRectangle(x, top, 2, 224 - top, hill.colour);
      }
    }
  },
};
