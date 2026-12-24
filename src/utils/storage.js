export const SAVED_STORE = "contribuguide.analyses.v1";
export const EXPLORED_STORE = "contribuguide.explored-issues.v1";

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
