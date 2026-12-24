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
  try {
    const journey = { ...emptyJourney(), ...JSON.parse(localStorage.getItem(JOURNEY_STORE) || "{}") };
    const maximumStage = !journey.selectedIssue ? 1 : !journey.analysis ? 2 : !journey.plan?.length ? 2 : 4;
    journey.stage = Math.max(1, Math.min(Number(journey.stage) || 1, maximumStage));
    return journey;
  }
  catch { return emptyJourney(); }
}

export function writeJourney(journey) {
  localStorage.setItem(JOURNEY_STORE, JSON.stringify(journey));
}
