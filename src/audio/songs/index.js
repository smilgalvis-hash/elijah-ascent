import { testSong } from "./test-song.js";
import { beforeTheThrone } from "./before-the-throne.js";
import { theGardenGate } from "./the-garden-gate.js";
import { theBurningAltar } from "./the-burning-altar.js";
import { theHeraldsTower } from "./the-heralds-tower.js";
import { aProphetWaits } from "./a-prophet-waits.js";
import { threeTrials } from "./three-trials.js";
import { theGatesOfPearl } from "./the-gates-of-pearl.js";
import { stageStartJingle, deathJingle, powerReceivedJingle, angelDefeatedJingle } from "./jingles.js";

/** Every looping song by id; each unit that writes a song adds it here, and the jukebox lists them all. */
export const songs = {
  "test-song": testSong,
  "before-the-throne": beforeTheThrone,
  "the-garden-gate": theGardenGate,
  "the-burning-altar": theBurningAltar,
  "the-heralds-tower": theHeraldsTower,
  "a-prophet-waits": aProphetWaits,
  "three-trials": threeTrials,
  "the-gates-of-pearl": theGatesOfPearl,
};

/** Every jingle by id: played once with `audio.playJingle`, then the song returns. */
export const jingles = {
  "stage-start": stageStartJingle,
  death: deathJingle,
  "power-received": powerReceivedJingle,
  "angel-defeated": angelDefeatedJingle,
};
