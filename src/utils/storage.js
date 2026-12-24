export const SAVED_STORE = "contribuguide.analyses.v1";
export const EXPLORED_STORE = "contribuguide.explored-issues.v1";
export const JOURNEY_STORE = "contribuguide.journey.v1";

export const emptyJourney = () => ({ stage: 1, selectedIssue: null, analysis: null, plan: [], planChecks: [], prepChecks: [], preparationComplete: false, savedToLibrary: false });

export function readSaved() {
  try { return JSON.parse(localStorage.getItem(SAVED_STORE) || "[]"); }
  catch { return []; }
}

export function writeSaved(items) {
  localStorage.setItem(SAVED_STORE, JSON.stringify(items));
}

export function readExploredCount() {
  try { return JSON.parse(localStorage.getItem(EXPLORED_STORE) || "[]").length; }
  catch { return 0; }
}

export function readJourney() {
  try { return { ...emptyJourney(), ...JSON.parse(localStorage.getItem(JOURNEY_STORE) || "{}") }; }
  catch { return emptyJourney(); }
}

export function writeJourney(journey) {
  localStorage.setItem(JOURNEY_STORE, JSON.stringify(journey));
}
