const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export function estimateIssueDifficulty(title, body = "") {
  const text = `${title} ${body}`;
  const complexity = (text.match(/refactor|architecture|performance|security|migration|multiple|complex/gi) || []).length;
  const small = (text.match(/typo|spelling|documentation|copy|label|color|colour/gi) || []).length;
  return small && complexity === 0 ? "Beginner" : complexity >= 2 || text.length > 1800 ? "Advanced" : "Intermediate";
}

function parseIssueUrl(value) {
  let url;
  try { url = new URL(value.trim()); }
  catch { throw Error("Enter a complete GitHub issue URL, such as https://github.com/owner/repo/issues/123."); }
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.hostname.toLowerCase() !== "github.com" || parts.length < 4 || parts[2] !== "issues" || !/^\d+$/.test(parts[3]))
    throw Error("That URL does not look like a GitHub issue. Use github.com/owner/repo/issues/123.");
  return { owner: parts[0], repo: parts[1], number: parts[3] };
}

function analyzeText(title, body, url, source, labels = []) {
  const text = `${title} ${body}`;
  const rules = [
    ["React", /react|jsx|component|hook/i], ["JavaScript", /javascript|typescript|\.js\b|\.ts\b|frontend|front-end/i],
    ["CSS & styling", /css|style|layout|responsive|tailwind/i], ["Accessibility", /accessibility|a11y|screen reader|keyboard/i],
    ["Testing", /test|spec|coverage|regression/i], ["API integration", /api|endpoint|request|fetch|backend|server/i],
    ["Documentation", /readme|docs?|documentation|guide/i], ["Python", /python|\.py\b|django|flask/i],
    ["Data & databases", /database|sql|query|schema|migration/i], ["Build tooling", /vite|webpack|build|bundler|config/i],
  ];
  const skills = rules.filter(([, pattern]) => pattern.test(text)).map(([skill]) => skill).slice(0, 5);
  return {
    id: makeId(), title: title || "Manual issue analysis", body: body.trim(), url: url || "", source,
    labels, difficulty: estimateIssueDifficulty(title, body),
    skills: skills.length ? skills : ["Repository exploration", "Clear communication"],
    steps: [`Read the issue and any linked context in ${source}.`, "Find the relevant code, configuration, or documentation in the repository.", `Make a focused change that addresses: ${title || "the reported issue"}.`, "Run the project checks that cover the changed area and review the diff.", "Open a pull request that links this issue and explains the change."],
    createdAt: new Date().toISOString(),
  };
}

export async function analyzeIssue(input, description) {
  if (input.trim()) {
    const parsed = parseIssueUrl(input);
    let response;
    try { response = await fetch(`https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/issues/${parsed.number}`, { headers: { Accept: "application/vnd.github+json" } }); }
    catch { throw Error("Could not reach GitHub. Check your connection and try again, or paste the issue description below."); }
    if (response.status === 404) throw Error("Issue not found. It may be private, deleted, or the URL may be incorrect.");
    if (response.status === 403 || response.status === 429) throw Error("GitHub API rate limit reached. Try later, or paste the issue description below.");
    if (!response.ok) throw Error(`GitHub returned an error (${response.status}). Try again or paste the issue description below.`);
    const issue = await response.json();
    if (issue.pull_request) throw Error("That URL points to a pull request, not an issue. Enter an issue URL instead.");
    return analyzeText(issue.title, issue.body || "No description was provided for this issue.", issue.html_url || input, `${parsed.owner}/${parsed.repo}`, (issue.labels || []).map((label) => typeof label === "string" ? label : label.name));
  }
  if (!description.trim()) throw Error("Paste an issue description or enter a public GitHub issue URL to get started.");
  const title = description.trim().split("\n").find((line) => line.trim())?.replace(/^#+\s*/, "").slice(0, 100) || "Manual issue analysis";
  return analyzeText(title, description, "", "Pasted description");
}
