function quoteLabel(label) {
  return `label:${/[\s"']/u.test(label) ? `"${label.replaceAll('"', '\\"')}"` : label}`;
}

export async function searchGitHubIssues({ keyword = "", repository = "", labels = [], page = 1, sort = "updated", perPage = 30, signal } = {}) {
  const terms = ["is:issue", "is:open"];
  if (keyword.trim()) terms.push(keyword.trim());
  if (repository.trim()) {
    const repo = repository.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/$/, "");
    terms.push(`repo:${repo}`);
  }
  labels.forEach((label) => terms.push(quoteLabel(label)));
  const params = new URLSearchParams({ q: terms.join(" "), sort: sort === "created" ? "created" : "updated", order: "desc", per_page: String(perPage), page: String(page) });
  let response;
  try {
    response = await fetch(`https://api.github.com/search/issues?${params}`, { headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, signal });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Could not reach GitHub. Check your connection and try again.");
  }
  if (response.status === 403 || response.status === 429) throw new Error("GitHub’s unauthenticated API rate limit was reached. Wait a little and try again.");
  if (!response.ok) {
    let detail = "";
    try { detail = (await response.json()).message || ""; } catch { /* non-JSON response */ }
    throw new Error(`GitHub returned an error (${response.status})${detail ? `: ${detail}` : ". Try again."}`);
  }
  return response.json();
}
