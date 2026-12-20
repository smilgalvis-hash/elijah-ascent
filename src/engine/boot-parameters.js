/**
 * Reads which scene the page boots into from its query string (contract C1), so any scene or
 * stage can be opened, played and screenshotted directly.
 */
export function readBootParameters(search) {
  const query = new URLSearchParams(search);
  const stageId = query.get("stage");
  if (stageId) return { sceneId: "stage", parameters: { stageId } };
  return { sceneId: query.get("scene") || "title", parameters: {} };
}
