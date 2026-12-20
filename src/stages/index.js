import { testStage } from "./test/test-stage.js";
import { gardenGate } from "./kerubiel/garden-gate.js";
import { burningAltar } from "./seraphiel/burning-altar.js";
import { heraldsTower } from "./gabriel/heralds-tower.js";

/** Every C5 stage definition by id, as `?stage=<id>` and the stage select name them; each trial adds its own. */
export const stages = {
  test: testStage,
  kerubiel: gardenGate,
  seraphiel: burningAltar,
  gabriel: heraldsTower,
};
