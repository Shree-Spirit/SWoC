export const SAVED_STORE = "contribuguide.analyses.v1";
export const EXPLORED_STORE = "contribuguide.explored-issues.v1";
export const JOURNEY_STORE = "contribuguide.journey.v1";
export const ISSUE_WORKSPACE_STORE = "contribuguide.issue-workspaces.v1";

export const ISSUE_CHECKLIST = [
  ["understanding", "Read the issue description."],
  ["expected", "Understand the expected behavior."],
  ["sources", "Explore relevant repository files."],
  ["identify", "Identify the required changes."],
  ["implement", "Implement the solution locally."],
  ["review", "Review the proposed changes."],
  ["tests", "Run relevant tests."],
  ["errors", "Check for errors."],
  ["verify", "Verify the expected behavior."],
  ["commit", "Prepare a descriptive commit message."],
  ["pull-request", "Write the pull request description."],
  ["final-review", "Review the final changes."],
];

export function readIssueWorkspace(id) {
  try {
    const all = JSON.parse(localStorage.getItem(ISSUE_WORKSPACE_STORE) || "{}");
    return all[id] || { checks: {}, notes: "", proposals: {}, activePath: "", currentPath: "" };
  } catch { return { checks: {}, notes: "", proposals: {}, activePath: "", currentPath: "" }; }
}

export function writeIssueWorkspace(id, value) {
  const all = JSON.parse(localStorage.getItem(ISSUE_WORKSPACE_STORE) || "{}");
  all[id] = value;
  localStorage.setItem(ISSUE_WORKSPACE_STORE, JSON.stringify(all));
}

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
