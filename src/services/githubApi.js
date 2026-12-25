const API_ROOT = "https://api.github.com";
const API_HEADERS = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };

function quoteLabel(label) {
  return `label:${/[\s"']/u.test(label) ? `"${label.replaceAll('"', '\\"')}"` : label}`;
}

function normalizeGitHubError(response, detail = "") {
  if (response.status === 403 || response.status === 429) return new Error("GitHub’s unauthenticated API rate limit was reached. Wait a little and try again.");
  if (response.status === 404) return new Error("That GitHub user or repository could not be found, or it is not public.");
  return new Error(`GitHub returned an error (${response.status})${detail ? `: ${detail}` : ". Try again."}`);
}

async function githubJson(url, { signal, allowNotFound = false } = {}) {
  let response;
  try {
    response = await fetch(url, { headers: API_HEADERS, signal });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Could not reach GitHub. Check your connection and try again.");
  }
  if (allowNotFound && response.status === 404) return null;
  if (!response.ok) {
    let detail = "";
    try { detail = (await response.json()).message || ""; } catch { /* non-JSON response */ }
    throw normalizeGitHubError(response, detail);
  }
  return response.json();
}

function repoApiPath(owner, repo, suffix = "") {
  return `${API_ROOT}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}${suffix}`;
}

export async function getGitHubIssue(owner, repo, issueNumber, { signal } = {}) {
  if (!/^\d+$/u.test(String(issueNumber))) throw new Error("Issue number must be a positive integer.");
  const issue = await githubJson(repoApiPath(owner, repo, `/issues/${encodeURIComponent(issueNumber)}`), { signal });
  if (issue.pull_request) throw new Error("This URL points to a pull request, not an issue.");
  return issue;
}

export async function getGitHubRepository(owner, repo, { signal } = {}) {
  return githubJson(repoApiPath(owner, repo), { signal });
}

export async function getGitHubRepositoryLanguages(owner, repo, { signal } = {}) {
  return githubJson(repoApiPath(owner, repo, "/languages"), { signal });
}

export async function getGitHubRepositoryContents(owner, repo, path = "", { ref, signal } = {}) {
  const cleanPath = String(path || "").replace(/^\/+|\/+$/g, "");
  if (cleanPath.split("/").some((part) => part === ".." || part === ".")) throw new Error("Invalid repository path.");
  const encodedPath = cleanPath ? `/${cleanPath.split("/").map(encodeURIComponent).join("/")}` : "";
  const params = new URLSearchParams();
  if (ref) params.set("ref", ref);
  const query = params.size ? `?${params}` : "";
  const content = await githubJson(`${repoApiPath(owner, repo, `/contents${encodedPath}`)}${query}`, { signal });
  if (Array.isArray(content)) return content;
  if (content.type !== "file") throw new Error("This repository item is not a file or directory that can be opened here.");
  if (content.size > 1_000_000 || content.truncated) throw new Error("This file is too large to preview through GitHub’s contents API. Open a smaller file or view the original on GitHub.");
  if (content.encoding !== "base64" || typeof content.content !== "string") throw new Error("GitHub did not provide a previewable file body for this item.");
  try {
    const bytes = Uint8Array.from(atob(content.content.replace(/\s/g, "")), (character) => character.charCodeAt(0));
    return { ...content, text: new TextDecoder().decode(bytes) };
  } catch {
    throw new Error("GitHub returned file content that could not be decoded as text.");
  }
}

export async function getGitHubReadme(owner, repo, { ref, signal } = {}) {
  const params = new URLSearchParams();
  if (ref) params.set("ref", ref);
  const query = params.size ? `?${params}` : "";
  const content = await githubJson(`${repoApiPath(owner, repo, "/readme")}${query}`, { signal, allowNotFound: true });
  if (!content) return null;
  if (content.size > 1_000_000 || content.truncated) throw new Error("The README is too large to preview through GitHub’s contents API.");
  if (content.encoding !== "base64" || typeof content.content !== "string") throw new Error("GitHub did not provide a previewable README body.");
  const bytes = Uint8Array.from(atob(content.content.replace(/\s/g, "")), (character) => character.charCodeAt(0));
  return { ...content, text: new TextDecoder().decode(bytes) };
}

export async function getGitHubIssueComments(owner, repo, issueNumber, { page = 1, perPage = 50, signal } = {}) {
  const params = new URLSearchParams({ per_page: String(perPage), page: String(page), sort: "created", direction: "asc" });
  return githubJson(`${repoApiPath(owner, repo, `/issues/${encodeURIComponent(issueNumber)}/comments`)}?${params}`, { signal });
}

export async function resolveRepositorySearch(value, { signal } = {}) {
  const input = value.trim();
  if (!input) return { kind: "all", value: "", repositories: [] };
  if (/[\u0000-\u001f\u007f]/u.test(input) || input.length > 100) throw new Error("Enter a valid GitHub username or repository name.");

  const githubUrl = input.replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/$/, "");
  if (githubUrl.includes("/")) {
    const parts = githubUrl.split("/");
    if (parts.length !== 2 || !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/u.test(parts[0]) || !/^[A-Za-z0-9._-]+$/u.test(parts[1]) || parts[1] === "." || parts[1] === "..") {
      throw new Error("Enter a GitHub username or a repository in owner/repository format.");
    }
    const repo = await githubJson(`${API_ROOT}/repos/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}`, { signal, allowNotFound: true });
    if (!repo) throw new Error(`Repository ${parts[0]}/${parts[1]} was not found or is not public.`);
    return { kind: "repo", value: repo.full_name, repositories: [repo] };
  }

  if (!/^[A-Za-z0-9._-]+$/u.test(input) || input === "." || input === "..") throw new Error("Use letters, numbers, periods, underscores, or hyphens for a GitHub username or repository name.");
  const validLogin = input.length <= 39 && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/u.test(input);
  if (validLogin) {
    const user = await githubJson(`${API_ROOT}/users/${encodeURIComponent(input)}`, { signal, allowNotFound: true });
    if (user) {
      const repositories = [];
      for (let page = 1; page <= 10; page += 1) {
        const params = new URLSearchParams({ type: "public", sort: "updated", per_page: "100", page: String(page) });
        const items = await githubJson(`${API_ROOT}/users/${encodeURIComponent(user.login)}/repos?${params}`, { signal });
        repositories.push(...items);
        if (items.length < 100) break;
      }
      return { kind: "user", value: user.login, repositories };
    }
  }

  const params = new URLSearchParams({ q: `${input} in:name`, sort: "stars", order: "desc", per_page: "10", page: "1" });
  const result = await githubJson(`${API_ROOT}/search/repositories?${params}`, { signal });
  return { kind: "repository-name", value: input, repositories: result.items || [] };
}

export async function searchGitHubIssues({ keyword = "", repository = "", repositoryKind = "repo", labels = [], page = 1, sort = "updated", perPage = 30, signal } = {}) {
  const terms = [];
  if (repository.trim() && repositoryKind === "repo") terms.push(`repo:${repository.trim()}`);
  if (repository.trim() && repositoryKind === "user") terms.push(`user:${repository.trim()}`);
  if (repositoryKind === "none" || repositoryKind === "pending" || repositoryKind === "repository-name") return { total_count: 0, items: [] };
  terms.push("is:issue", "is:open");
  if (keyword.trim()) terms.push(keyword.trim());
  labels.forEach((label) => terms.push(quoteLabel(label)));
  const params = new URLSearchParams({ q: terms.join(" "), sort: sort === "created" ? "created" : "updated", order: "desc", per_page: String(perPage), page: String(page) });
  return githubJson(`${API_ROOT}/search/issues?${params}`, { signal });
}
