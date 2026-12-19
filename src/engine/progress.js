export const PROGRESS_STORAGE_KEY = "elijah-ascent.progress";

const TRIAL_IDS = ["kerubiel", "seraphiel", "gabriel"];
const MAIN_WEAPON = "light-bolt";

const isListOfText = (value) => Array.isArray(value) && value.every((item) => typeof item === "string");

function readStored(storage) {
  try {
    const stored = JSON.parse(storage?.getItem(PROGRESS_STORAGE_KEY) ?? "null");
    if (stored && isListOfText(stored.cleared) && isListOfText(stored.powers)) return stored;
  } catch {
    // A corrupt value is the same as none: the session starts fresh.
  }
  return { cleared: [], powers: [] };
}

/**
 * The C9 session progress: which trials Elijah has cleared and which powers he owns, kept in
 * memory and mirrored to `storage` so it survives a reload in the same tab.
 */
export function createProgress(storage) {
  const stored = readStored(storage);
  const cleared = new Set(stored.cleared);
  const powers = new Set(stored.powers);

  const save = () => {
    try {
      storage?.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ cleared: [...cleared], powers: [...powers] }));
    } catch {
      // Memory stays the truth when the browser refuses to store.
    }
  };

  return {
    clearTrial(angelId) {
      cleared.add(angelId);
      save();
    },
    isCleared(angelId) {
      return cleared.has(angelId);
    },
    allTrialsCleared() {
      return TRIAL_IDS.every((id) => cleared.has(id));
    },
    grantPower(weaponId) {
      powers.add(weaponId);
      save();
    },
    ownsPower(weaponId) {
      return weaponId === MAIN_WEAPON || powers.has(weaponId);
    },
  };
}

function sessionStorageOrNone() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

/** The game's one progress, shared by every scene that reads or records it. */
export const progress = createProgress(sessionStorageOrNone());
