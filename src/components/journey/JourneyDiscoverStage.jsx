import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ExternalLink, Github, LoaderCircle, Search, X } from "lucide-react";
import { searchGitHubIssues } from "../../services/githubApi.js";

const SUGGESTED_LABELS = ["bug", "documentation", "WordPress", "enhancement", "good first issue", "help wanted", "feature request", "question", "performance", "accessibility"];

function repoName(issue) {
  return issue.repository_url?.split("/repos/")[1] || "Unknown repository";
}

export default function JourneyDiscoverStage({ onStart }) {
  const [keyword, setKeyword] = useState("");
  const [repository, setRepository] = useState("");
  const [draftLabels, setDraftLabels] = useState([]);
  const [labels, setLabels] = useState([]);
  const [sort, setSort] = useState("updated");
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const id = ++requestId.current;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      searchGitHubIssues({ keyword, repository, labels, sort, page, signal: controller.signal, perPage: 12 })
        .then((data) => {
          if (id !== requestId.current) return;
          setItems((current) => page === 1 ? data.items : [...current, ...data.items]);
          setTotal(data.total_count || 0);
        })
        .catch((requestError) => {
          if (requestError.name !== "AbortError" && id === requestId.current) setError(requestError.message || "Could not load GitHub issues.");
        })
        .finally(() => { if (id === requestId.current) setLoading(false); });
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [keyword, repository, labels, sort, page, refresh]);

  const availableLabels = useMemo(() => {
    const found = new Map();
    items.forEach((issue) => (issue.labels || []).forEach((label) => {
      const key = label.name.toLowerCase();
      if (!found.has(key)) found.set(key, label.name);
    }));
    const actual = [...found.values()];
    return [...new Set([...SUGGESTED_LABELS.filter((name) => found.has(name.toLowerCase())).map((name) => found.get(name.toLowerCase())), ...actual])];
  }, [items]);

  const applyLabels = () => { setPage(1); setLabels(draftLabels); };
  const clearFilters = () => { setKeyword(""); setRepository(""); setLabels([]); setDraftLabels([]); setSort("updated"); setPage(1); };
  const toggleLabel = (name) => setDraftLabels((current) => current.includes(name) ? current.filter((label) => label !== name) : [...current, name]);

  return <div className="journey-stage-discover">
    <div className="journey-stage-toolbar"><div><span className="journey-kicker">LIVE FROM GITHUB</span><p>Search real open issues. Suggested labels appear only when GitHub returns them.</p></div></div>
    <div className="journey-discover-panel">
      <div className="journey-discover-search">
        <label><span>KEYWORDS</span><span className="journey-discover-input"><Search size={15} /><input value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="Search open issues" /></span></label>
        <label><span>REPOSITORY</span><input value={repository} onChange={(event) => { setRepository(event.target.value); setPage(1); }} placeholder="owner/repository" /></label>
        <label><span>SORT BY</span><select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}><option value="updated">Recently updated</option><option value="created">Recently created</option></select></label>
      </div>
      <div className="journey-discover-filter-head"><strong>AVAILABLE LABELS</strong><span>Select one or more, then apply.</span></div>
      <div className="journey-discover-labels">{availableLabels.length ? availableLabels.map((label) => <button type="button" key={label} className={`journey-discover-chip ${draftLabels.includes(label) ? "active" : ""}`} onClick={() => toggleLabel(label)}>{label}</button>) : <span className="journey-discover-hint">Load issues to see labels supplied by GitHub.</span>}</div>
      <div className="journey-discover-actions"><button type="button" className="journey-discover-apply" onClick={applyLabels}>Apply labels</button><button type="button" className="journey-discover-clear" onClick={clearFilters}><X size={13} /> Clear filters</button></div>
    </div>
    <div className="journey-discover-results-head"><strong>{total.toLocaleString()} matching issues</strong>{labels.length > 0 && <span>Active: {labels.join(", ")}</span>}</div>
    {loading && <div className="journey-discover-loading" role="status"><LoaderCircle className="spin" size={17} /> Fetching public issues from GitHub…</div>}
    {error && <div className="journey-discover-error" role="alert">{error}<button type="button" onClick={() => setRefresh((value) => value + 1)}>Retry</button></div>}
    {!loading && !error && !items.length && <div className="journey-discover-empty">No issues match these filters. Try another search or clear filters.</div>}
    <div className="journey-discover-grid">{items.map((issue) => {
      const excerpt = (issue.body || "No description was provided.").replace(/```[\s\S]*?```/g, " ").replace(/[#>*_`\[\]()!]/g, " ").replace(/\s+/g, " ").trim();
      return <article className="journey-discover-card" key={issue.id}>
        <div className="journey-discover-card-top"><span>#{issue.number}</span><span>{issue.state}</span></div>
        <h4>{issue.title}</h4><div className="journey-discover-repo"><Github size={13} /> {repoName(issue)}</div>
        <p>{excerpt.slice(0, 190)}{excerpt.length > 190 ? "…" : ""}</p>
        <div className="journey-discover-card-labels">{(issue.labels || []).map((label) => <span key={label.id ?? label.name}>{label.name}</span>)}</div>
        <div className="journey-discover-meta">by {issue.user?.login || "unknown"} · created {new Date(issue.created_at).toLocaleDateString()} · updated {new Date(issue.updated_at).toLocaleDateString()}</div>
        <div className="journey-discover-card-actions"><a href={issue.html_url} target="_blank" rel="noreferrer">View on GitHub <ExternalLink size={12} /></a><button type="button" onClick={() => onStart(issue)}>Understand issue <ArrowRight size={13} /></button></div>
      </article>;
    })}</div>
    {!loading && items.length < total && items.length > 0 && <button type="button" className="journey-discover-more" onClick={() => setPage((value) => value + 1)}>Load more issues</button>}
  </div>;
}
