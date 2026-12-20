import { Screen } from "./engine/screen.js";
import { Input, attachKeyboard } from "./engine/input.js";
import { scenes } from "./engine/scenes.js";
import { startLoop } from "./engine/loop.js";
import { readBootParameters } from "./engine/boot-parameters.js";
import { TitleScene } from "./screens/title-scene.js";
import { StageSelectScene, seedProgressFromQuery } from "./screens/stage-select-scene.js";
import { HeavenScene } from "./screens/heaven-scene.js";
import { Jukebox } from "./screens/jukebox.js";
import { StageScene } from "./world/stage-scene.js";
import { PowerReceivedScene } from "./angels/power-received-scene.js";
import { audio } from "./audio/audio.js";
import { MuteIndicator } from "./audio/mute-indicator.js";

const screen = new Screen(document.getElementById("screen"));
screen.fitTo(window);
window.addEventListener("resize", () => screen.fitTo(window));

const input = new Input();
attachKeyboard(input, window);

// Sound waits for the player's first key press or click (NFR7).
const unlockAudio = () => audio.unlock();
window.addEventListener("keydown", unlockAudio);
window.addEventListener("pointerdown", unlockAudio);
const muteIndicator = new MuteIndicator();

scenes.register("title", () => new TitleScene());
scenes.register("stage-select", () => new StageSelectScene());
scenes.register("heaven", () => new HeavenScene());
scenes.register("jukebox", () => new Jukebox());
scenes.register("stage", () => new StageScene());
scenes.register("power-received", () => new PowerReceivedScene());

seedProgressFromQuery(window.location.search);
const boot = readBootParameters(window.location.search);
scenes.change(boot.sceneId, boot.parameters);

startLoop({
  update() {
    input.step();
    if (input.pressed("mute")) muteIndicator.show(audio.toggleMute());
    scenes.update(input);
    muteIndicator.update();
  },
  draw() {
    scenes.draw(screen);
    muteIndicator.draw(screen);
  },
  requestFrame: (callback) => window.requestAnimationFrame(callback),
});
