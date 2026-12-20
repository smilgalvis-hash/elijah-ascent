/**
 * Reads which scene the page boots into from its query string (contract C1), so any scene or
 * stage can be opened, played and screenshotted directly; `powers=all` lends a stage every power.
 */
export function readBootParameters(search) {
  const query = new URLSearchParams(search);
  const stageId = query.get("stage");
  if (stageId) {
    const parameters = { stageId };
    if (query.get("powers") === "all") parameters.powers = "all";
    return { sceneId: "stage", parameters };
  }
  return { sceneId: query.get("scene") || "title", parameters: {} };
}
