import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, ExternalLink, Github, LoaderCircle, Search, SlidersHorizontal, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppState } from "./AppContext.jsx";
import { EXPLORED_STORE } from "./utils/storage.js";
import { resolveRepositorySearch, searchGitHubIssues } from "./services/githubApi.js";

const SUGGESTED_LABELS = ["bug", "documentation", "wordpress", "enhancement", "good first issue", "help wanted", "feature request", "question", "performance", "accessibility"];
const FEATURED_LABELS = ["bug", "documentation", "wordpress", "good first issue", "help wanted", "enhancement"];
const PAGE_SIZE = 30;

function issueWorkspacePath(issue) {
  const path = issue.repository_url?.split("/repos/")[1]?.split("/") || [];
  if (path.length !== 2 || !issue.number) return "/explore";
  return `/issue/${encodeURIComponent(path[0])}/${encodeURIComponent(path[1])}/${encodeURIComponent(issue.number)}`;
}

function IssueCard({ issue, onSave, isSaved, onOpen }) {
  const repo = issue.repository_url.split("/repos/")[1] || issue.repository_url;
  const excerpt = (issue.body || "No description was provided.").replace(/```[\s\S]*?```/g, " ").replace(/[#>*_`\[\]()!]/g, " ").replace(/\s+/g, " ").trim();
  return <article className="explorer-issue-card" tabIndex={0} onClick={(event) => { if (!event.target.closest("a, button")) onOpen(issue); }} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onOpen(issue); } }}>
    <div className="explorer-issue-top"><span className={`issue-state ${issue.state}`}>{issue.state}</span><span>#{issue.number}</span></div>
    <h3><Link className="explorer-issue-title-link" to={issueWorkspacePath(issue)} onClick={() => onOpen(issue)}>{issue.title}</Link></h3>
    <div className="explorer-repo"><Github size={14} /> {repo}</div>
    <p className="explorer-excerpt">{excerpt.slice(0, 210)}{excerpt.length > 210 ? "…" : ""}</p>
    <div className="explorer-labels">{issue.labels.map((label) => <span className="explorer-label" key={label.id ?? label.name} style={{ "--label-color": `#${label.color || "6963db"}` }}>{label.name}</span>)}</div>
    <div className="explorer-issue-meta"><span>by {issue.user?.login || "unknown"}</span>{issue.repository?.language && <span>{issue.repository.language}</span>}<span>Created {new Date(issue.created_at).toLocaleDateString()}</span><span>Updated {new Date(issue.updated_at).toLocaleDateString()}</span></div>
    <div className="explorer-card-actions"><Link className="explorer-view-link explorer-open-workspace-link" to={issueWorkspacePath(issue)} onClick={() => onOpen(issue)}>Open issue workspace <ChevronRight size={14} /></Link><a className="explorer-original-link" href={issue.html_url} target="_blank" rel="noreferrer">Original on GitHub <ExternalLink size={13} /></a><button className="explorer-save" onClick={() => onSave(issue)} disabled={isSaved}>{isSaved ? "Saved" : "Save issue"}</button></div>
  </article>;
}

export default function IssueExplorer({ onSaveIssue = () => {}, savedIssueIds = [], compact = false }) {
  const { setJourney } = useAppState();
  const [keyword, setKeyword] = useState("");
  const [repository, setRepository] = useState("");
  const [repositoryFilter, setRepositoryFilter] = useState({ kind: "all", value: "" });
  const [repositoryCandidates, setRepositoryCandidates] = useState([]);
  const [repositoryLookupKind, setRepositoryLookupKind] = useState("");
  const [repositoryLookupLoading, setRepositoryLookupLoading] = useState(false);
  const [repositoryLookupError, setRepositoryLookupError] = useState("");
  const [selectedRepository, setSelectedRepository] = useState(null);
  const [selectedLabels, setSelectedLabels] = useState([]);
  const [sort, setSort] = useState("updated");
  const [issues, setIssues] = useState([]);
  const [labelOptions, setLabelOptions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [retry, setRetry] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setRepositoryLookupError("");
      setRepositoryCandidates([]);
      setRepositoryLookupKind("");
      setSelectedRepository(null);
      if (!repository.trim()) {
        setRepositoryLookupLoading(false);
        setRepositoryFilter((current) => current.kind === "all" ? current : { kind: "all", value: "" });
        return;
      }
      setRepositoryLookupLoading(true);
      setRepositoryFilter({ kind: "pending", value: "" });
      try {
        const result = await resolveRepositorySearch(repository, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setRepositoryLookupKind(result.kind);
        setRepositoryCandidates(result.repositories || []);
        if (result.kind === "repo") setSelectedRepository(result.repositories[0] || null);
        setRepositoryFilter(result.kind === "repository-name"
          ? { kind: "repository-name", value: result.value }
          : { kind: result.kind, value: result.value });
      } catch (lookupError) {
        if (lookupError.name !== "AbortError") {
          setRepositoryLookupError(lookupError.message || "Could not search GitHub repositories.");
          setRepositoryFilter({ kind: "none", value: "" });
        }
      } finally {
        if (!controller.signal.aborted) setRepositoryLookupLoading(false);
      }
    }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [repository]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword), 400);
    return () => clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    const id = ++requestId.current;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    searchGitHubIssues({ keyword: debouncedKeyword, repository: repositoryFilter.value, repositoryKind: repositoryFilter.kind, labels: selectedLabels, page: page + 1, sort, signal: controller.signal })
      .then((data) => {
        if (id !== requestId.current) return;
        setIssues((current) => page ? [...current, ...data.items] : data.items);
        setLabelOptions((current) => [...new Map([...current, ...data.items.flatMap((issue) => issue.labels.map((label) => label.name))].map((name) => [name.toLowerCase(), name])).values()]);
        try {
          const prior = JSON.parse(localStorage.getItem(EXPLORED_STORE) || "[]");
          const known = new Map(prior.map((issue) => [issue.id, issue]));
          data.items.forEach((issue) => known.set(issue.id, { id: issue.id, title: issue.title, url: issue.html_url, repository: issue.repository_url.split("/repos/")[1] || "", labels: issue.labels.map((label) => label.name), updatedAt: issue.updated_at }));
          localStorage.setItem(EXPLORED_STORE, JSON.stringify([...known.values()].slice(-1000)));
        } catch { /* dashboard can still use current session results */ }
        setTotal(data.total_count);
      })
      .catch((e) => { if (e.name !== "AbortError" && id === requestId.current) { setError(e.message); if (!page) { setIssues([]); setTotal(0); } } })
      .finally(() => { if (id === requestId.current) setLoading(false); });
    return () => controller.abort();
  }, [debouncedKeyword, repositoryFilter, selectedLabels, page, sort, retry]);

  const allLabels = useMemo(() => {
    const names = [...new Set([...labelOptions, ...issues.flatMap((issue) => issue.labels.map((label) => label.name))])];
    const suggested = SUGGESTED_LABELS.map((label) => names.find((name) => name.toLowerCase() === label)).filter(Boolean);
    if (compact) return FEATURED_LABELS.map((label) => names.find((name) => name.toLowerCase() === label)).filter(Boolean);
    return [...suggested, ...names.filter((name) => !SUGGESTED_LABELS.includes(name.toLowerCase())).sort((a, b) => a.localeCompare(b))];
  }, [issues, labelOptions, compact]);

  const sortedIssues = useMemo(() => [...issues].sort((a, b) => sort === "created" ? new Date(b.created_at) - new Date(a.created_at) : sort === "alpha" ? a.title.localeCompare(b.title) : new Date(b.updated_at) - new Date(a.updated_at)), [issues, sort]);
  const toggleLabel = (label) => { setPage(0); setSelectedLabels((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label]); };
  const clearFilters = () => { setKeyword(""); setRepository(""); setRepositoryFilter({ kind: "all", value: "" }); setRepositoryCandidates([]); setRepositoryLookupKind(""); setRepositoryLookupError(""); setSelectedRepository(null); setSelectedLabels([]); setPage(0); };
  const selectRepository = (repo) => { setSelectedRepository(repo); setRepositoryFilter({ kind: "repo", value: repo.full_name }); setPage(0); };
  const openIssue = (issue) => {
    setJourney((current) => ({ ...current, stage: 2, selectedIssue: issue, issueId: issue.id, analysis: null, plan: [], planChecks: [], prepChecks: {}, preparationComplete: false, savedToLibrary: false }));
  };

  return <section id={compact ? "home-issue-explorer" : "explore-issues"} className={`explorer-section ${compact ? "explorer-compact" : ""}`}>
    <div className="explorer-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> GITHUB ISSUE EXPLORER</div><h2>Find an issue worth <span>solving.</span></h2><p>Search real open issues from public GitHub repositories and filter by their actual labels.</p></div></div>
    <div className="explorer-panel">
      <div className="explorer-search-row">
        <label className="explorer-search"><Search size={18} /><input aria-label="Search issues by keywords" placeholder="Search issue titles and descriptions…" value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(0); }} />{keyword && <button aria-label="Clear search" onClick={() => setKeyword("")}><X size={15} /></button>}</label>
        <label className="explorer-repo-input"><Github size={16} /><input aria-label="Filter by repository" placeholder="Enter GitHub username or owner/repository" value={repository} onChange={(e) => { setRepository(e.target.value); setPage(0); }} /></label>
      </div>
      <p className="explorer-repo-help">Search repositories owned by a GitHub user or enter a specific repository.</p>
      {repositoryLookupLoading && <div className="explorer-repository-status" role="status"><LoaderCircle className="spin" size={16} /> {repository.includes("/") ? "Checking repository…" : "Searching GitHub user and repositories…"}</div>}
      {repositoryLookupError && <div className="explorer-repository-error" role="alert">{repositoryLookupError}</div>}
      {repositoryCandidates.length > 0 && <section className="explorer-repository-results" aria-label="Repository matches"><div className="explorer-repository-results-heading"><strong>{repositoryLookupKind === "user" ? `Public repositories owned by ${repositoryFilter.value}` : repositoryLookupKind === "repo" ? "Selected repository" : "Repository name matches"}</strong>{repositoryLookupKind === "user" && <span>{repositoryCandidates.length} found</span>}</div><div className="explorer-repository-list">{repositoryCandidates.map((repo) => <article className={`explorer-repository-card ${selectedRepository?.id === repo.id && repositoryFilter.kind === "repo" ? "selected" : ""}`} key={repo.id}><div className="explorer-repository-card-main"><a href={repo.html_url} target="_blank" rel="noreferrer">{repo.full_name}</a><p>{repo.description || "No description provided by the repository owner."}</p><div className="explorer-repository-meta"><span>Owner: {repo.owner?.login || repo.full_name.split("/")[0]}</span>{repo.language && <span>{repo.language}</span>}{repo.stargazers_count != null && <span>★ {Number(repo.stargazers_count).toLocaleString()}</span>}{repo.open_issues_count != null && <span>{Number(repo.open_issues_count).toLocaleString()} open issues &amp; PRs</span>}</div></div><button type="button" className="explorer-repository-select" onClick={() => selectRepository(repo)}>{selectedRepository?.id === repo.id && repositoryFilter.kind === "repo" ? "Selected" : "Explore issues"}</button></article>)}</div>{repositoryLookupKind === "user" && selectedRepository && repositoryFilter.kind === "repo" && <button type="button" className="explorer-repository-clear" onClick={() => { setSelectedRepository(null); setRepositoryFilter({ kind: "user", value: repositoryFilter.value }); setPage(0); }}>Show issues across all repositories</button>}</section>}
      {!repositoryLookupLoading && !repositoryLookupError && repositoryLookupKind === "repository-name" && repositoryCandidates.length === 0 && <p className="explorer-repository-empty">No public repositories matched “{repositoryFilter.value}”. Check the spelling or try owner/repository.</p>}
      {!repositoryLookupLoading && !repositoryLookupError && repositoryLookupKind === "user" && repositoryCandidates.length === 0 && <p className="explorer-repository-empty">This GitHub user has no public repositories.</p>}
      <div className="explorer-filter-head"><span><SlidersHorizontal size={15} /> Filter by available labels</span><button className="clear-filters" onClick={clearFilters}>Clear filters</button></div>
      {allLabels.length ? <div className="explorer-chip-list">{allLabels.map((label) => <button key={label} className={`filter-chip ${selectedLabels.includes(label) ? "active" : ""}`} aria-pressed={selectedLabels.includes(label)} onClick={() => toggleLabel(label)}>{label}</button>)}</div> : <p className="explorer-label-hint">Labels appear here from GitHub issues in the current results.</p>}
      {selectedLabels.length > 0 && <div className="active-filters"><span>Active:</span>{selectedLabels.map((label) => <button key={label} onClick={() => toggleLabel(label)}>{label}<X size={12} /></button>)}</div>}
      <div className="explorer-results-head"><strong>{loading && !issues.length ? "Searching GitHub…" : `${total.toLocaleString()} matching issue${total === 1 ? "" : "s"}`}</strong><label>Sort by <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(0); }}><option value="updated">Recently updated</option><option value="created">Recently created</option><option value="alpha">Alphabetical</option></select></label></div>
      {error && <div className="error-message explorer-error" role="alert">{error}<button onClick={() => setRetry((value) => value + 1)}>Retry</button></div>}
      {loading && <div className="explorer-loading" role="status"><LoaderCircle className="spin" size={18} /> Fetching public issues from GitHub…</div>}
      {loading && issues.length === 0 && <div className="explorer-skeletons" aria-hidden="true">{[0, 1, 2].map((item) => <div className="explorer-skeleton" key={item}><i /><b /><span /><span /><div><em /><em /></div></div>)}</div>}
      {!loading && !error && sortedIssues.length === 0 && !["pending", "none", "repository-name"].includes(repositoryFilter.kind) && <div className="explorer-empty"><span className="empty-icon"><Search size={18} /></span><div><h3>No issues match these filters</h3><p>Try another keyword or clear some filters to broaden your search.</p></div><button onClick={clearFilters}>Clear filters</button></div>}
      <div className="explorer-grid">{sortedIssues.map((issue) => <IssueCard key={issue.id} issue={issue} onSave={onSaveIssue} onOpen={openIssue} isSaved={savedIssueIds.includes(`gh-${issue.id}`)} />)}</div>
      {!loading && issues.length < total && sortedIssues.length > 0 && <button className="explorer-more" onClick={() => setPage((value) => value + 1)} disabled={loading}>Load more issues</button>}
      <p className="explorer-limit-note">GitHub Search API returns up to 1,000 matches per query. Results are fetched 30 at a time.</p>
    </div>
  </section>;
}
