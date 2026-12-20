import { Screen } from "./engine/screen.js";
import { Input, attachKeyboard } from "./engine/input.js";
import { scenes } from "./engine/scenes.js";
import { startLoop } from "./engine/loop.js";
import { readBootParameters } from "./engine/boot-parameters.js";
import { PlaceholderTitle } from "./screens/placeholder-title.js";

const screen = new Screen(document.getElementById("screen"));
screen.fitTo(window);
window.addEventListener("resize", () => screen.fitTo(window));

const input = new Input();
attachKeyboard(input, window);

scenes.register("title", () => new PlaceholderTitle());

const boot = readBootParameters(window.location.search);
scenes.change(boot.sceneId, boot.parameters);

startLoop({
  update() {
    input.step();
    scenes.update(input);
  },
  draw() {
    scenes.draw(screen);
  },
  requestFrame: (callback) => window.requestAnimationFrame(callback),
});
