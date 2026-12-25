import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowDownToLine, ArrowLeft, ArrowUp, BookOpen, Check, ChevronRight, Copy, ExternalLink, File, Folder, Github, LoaderCircle, Search, Terminal, X } from "lucide-react";
import { useAppState } from "../AppContext.jsx";
import SafeMarkdown from "../components/SafeMarkdown.jsx";
import { getPlainEnglishSummary } from "../issueLanguage.js";
import { getGitHubIssue, getGitHubIssueComments, getGitHubReadme, getGitHubRepository, getGitHubRepositoryContents, getGitHubRepositoryLanguages } from "../services/githubApi.js";
import { ISSUE_CHECKLIST, readIssueWorkspace, writeIssueWorkspace } from "../utils/storage.js";
import "../styles/issue-workspace.css";

const formatDate = (value) => value ? new Date(value).toLocaleString() : "Not supplied";
const pathName = (path) => path.split("/").filter(Boolean).at(-1) || "Repository root";

function languageExtension(path) {
  const ext = path.split(".").pop()?.toLowerCase();
  return ({ js: "JavaScript", jsx: "React JSX", ts: "TypeScript", tsx: "React TSX", py: "Python", css: "CSS", html: "HTML", json: "JSON", md: "Markdown", yml: "YAML", yaml: "YAML", sh: "Shell", rs: "Rust", go: "Go" })[ext] || (ext ? ext.toUpperCase() : "Plain text");
}

function HighlightedSource({ text, path }) {
  const extension = path.split(".").pop()?.toLowerCase();
  const supportsHashComments = ["py", "sh", "yml", "yaml", "toml"].includes(extension);
  const commentPattern = supportsHashComments ? "#[^\\n]*" : extension === "css" ? "/\\*[\\s\\S]*?\\*/" : "//[^\\n]*";
  const tokenPattern = new RegExp(`(${commentPattern}|\\"(?:\\\\.|[^\\"\\\\])*\\"|'(?:\\\\.|[^'\\\\])*'|\\x60(?:\\\\.|[^\\x60\\\\])*\\x60|\\b\\d+(?:\\.\\d+)?\\b|\\b(?:async|await|break|case|catch|class|const|continue|def|else|export|extends|false|fn|for|from|function|if|impl|import|in|interface|let|match|new|null|of|package|pass|private|protected|public|pub|raise|return|self|static|struct|super|switch|this|throw|true|try|type|var|while|yield)\\b)`, "g");
  const chunks = [];
  let last = 0;
  let match;
  while ((match = tokenPattern.exec(text))) {
    if (match.index > last) chunks.push(text.slice(last, match.index));
    const token = match[0];
    const kind = /^(\/\/|#|\/\*)/.test(token) ? "comment" : /^(\"|'|`)/.test(token) ? "string" : /^\d/u.test(token) ? "number" : "keyword";
    chunks.push(<span key={`${match.index}-${kind}`} className={`source-token-${kind}`}>{token}</span>);
    last = tokenPattern.lastIndex;
  }
  if (last < text.length) chunks.push(text.slice(last));
  return <pre className="repository-source-code"><code className={`language-${extension || "text"}`}>{chunks}</code></pre>;
}

export default function IssueWorkspace() {
  const params = useParams();
  const { setJourney } = useAppState();
  const [routeError, setRouteError] = useState("");
  const route = useMemo(() => {
    try {
      const owner = decodeURIComponent(params.owner || "");
      const repo = decodeURIComponent(params.repo || "");
      const number = decodeURIComponent(params.issueNumber || "");
      if (!owner || !repo || !/^\d+$/u.test(number)) throw new Error();
      return { owner, repo, number, key: `${owner}/${repo}#${number}` };
    } catch { return null; }
  }, [params.owner, params.repo, params.issueNumber]);

  const [issue, setIssue] = useState(null);
  const [repository, setRepository] = useState(null);
  const [languages, setLanguages] = useState(null);
  const [comments, setComments] = useState([]);
  const [contents, setContents] = useState([]);
  const [readme, setReadme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [auxErrors, setAuxErrors] = useState({});
  const [fileBusy, setFileBusy] = useState(false);
  const [fileError, setFileError] = useState("");
  const [activeFile, setActiveFile] = useState(null);
  const [fileSearch, setFileSearch] = useState("");
  const [clipboardStatus, setClipboardStatus] = useState("");
  const [workspace, setWorkspace] = useState(() => route ? readIssueWorkspace(route.key) : { checks: {}, notes: "", proposals: {}, activePath: "", currentPath: "" });
  const openedSavedPath = useRef("");

  useEffect(() => {
    if (!route) { setRouteError("That issue address is not valid. Use /issue/owner/repository/issue-number."); setLoading(false); return; }
    setRouteError("");
    const savedWorkspace = readIssueWorkspace(route.key);
    setWorkspace(savedWorkspace);
    openedSavedPath.current = savedWorkspace.activePath || "";
    setIssue(null); setRepository(null); setLanguages(null); setComments([]); setContents([]); setReadme(null); setActiveFile(null); setLoadError(""); setAuxErrors({}); setLoading(true);
    const controller = new AbortController();
    const requests = [
      getGitHubIssue(route.owner, route.repo, route.number, { signal: controller.signal }),
      getGitHubRepository(route.owner, route.repo, { signal: controller.signal }),
      getGitHubRepositoryLanguages(route.owner, route.repo, { signal: controller.signal }),
      getGitHubRepositoryContents(route.owner, route.repo, savedWorkspace.currentPath || "", { signal: controller.signal }),
      getGitHubReadme(route.owner, route.repo, { signal: controller.signal }),
      getGitHubIssueComments(route.owner, route.repo, route.number, { signal: controller.signal }),
    ];
    Promise.allSettled(requests).then((results) => {
      if (controller.signal.aborted) return;
      const [issueResult, repoResult, languageResult, contentsResult, readmeResult, commentsResult] = results;
      if (issueResult.status === "fulfilled") setIssue(issueResult.value);
      else setLoadError(issueResult.reason?.message || "Could not load this issue from GitHub.");
      if (repoResult.status === "fulfilled") setRepository(repoResult.value);
      else setAuxErrors((current) => ({ ...current, repository: repoResult.reason?.message || "Could not load this public repository." }));
      if (languageResult.status === "fulfilled") setLanguages(languageResult.value);
      else setAuxErrors((current) => ({ ...current, languages: languageResult.reason?.message }));
      if (contentsResult.status === "fulfilled" && Array.isArray(contentsResult.value)) setContents(contentsResult.value);
      else setAuxErrors((current) => ({ ...current, contents: contentsResult.reason?.message || "Repository root could not be loaded." }));
      if (readmeResult.status === "fulfilled") setReadme(readmeResult.value);
      else setAuxErrors((current) => ({ ...current, readme: readmeResult.reason?.message || "README unavailable." }));
      if (commentsResult.status === "fulfilled") setComments(commentsResult.value);
      else setAuxErrors((current) => ({ ...current, comments: commentsResult.reason?.message || "Issue comments could not be loaded." }));
      setLoading(false);
    });
    return () => controller.abort();
  }, [route]);

  useEffect(() => {
    if (!route) return;
    try { writeIssueWorkspace(route.key, workspace); } catch { /* browser storage may be unavailable */ }
  }, [route, workspace]);

  const loadDirectory = useCallback(async (path) => {
    if (!route) return;
    setFileBusy(true); setFileError(""); setActiveFile(null);
    try {
      const result = await getGitHubRepositoryContents(route.owner, route.repo, path, { ref: repository?.default_branch });
      if (!Array.isArray(result)) throw new Error("This path is not a directory.");
      setContents(result); setWorkspace((current) => ({ ...current, currentPath: path }));
    } catch (error) { setFileError(error.message || "Could not load this directory."); }
    finally { setFileBusy(false); }
  }, [route, repository?.default_branch]);

  const openFile = useCallback(async (entry) => {
    if (!route) return;
    setFileBusy(true); setFileError(""); setActiveFile(null);
    try {
      const file = await getGitHubRepositoryContents(route.owner, route.repo, entry.path, { ref: repository?.default_branch });
      setActiveFile(file);
      setWorkspace((current) => ({ ...current, activePath: entry.path, proposals: current.proposals[entry.path] === undefined ? { ...current.proposals, [entry.path]: file.text } : current.proposals }));
    } catch (error) { setFileError(error.message || "Could not load this file."); }
    finally { setFileBusy(false); }
  }, [route, repository?.default_branch]);

  useEffect(() => {
    const savedPath = openedSavedPath.current;
    if (!savedPath || !repository) return;
    openedSavedPath.current = "";
    openFile({ path: savedPath });
  }, [repository, openFile]);

  const filteredContents = useMemo(() => {
    const search = fileSearch.trim().toLowerCase();
    const items = search ? contents.filter((item) => item.name.toLowerCase().includes(search)) : contents;
    return [...items].sort((a, b) => a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1);
  }, [contents, fileSearch]);
  const progress = Math.round((ISSUE_CHECKLIST.filter(([id]) => workspace.checks?.[id]).length / ISSUE_CHECKLIST.length) * 100);
  const totalLanguageBytes = languages ? Object.values(languages).reduce((sum, bytes) => sum + bytes, 0) : 0;

  const toggleCheck = (id) => setWorkspace((current) => ({ ...current, checks: { ...current.checks, [id]: !current.checks?.[id] } }));
  const updateProposal = (value) => setWorkspace((current) => ({ ...current, proposals: { ...current.proposals, [activeFile.path]: value } }));
  const copyText = async (value, message) => {
    try { await navigator.clipboard.writeText(value); setClipboardStatus(message); }
    catch { setClipboardStatus("Clipboard access is unavailable. Select and copy the text manually."); }
    window.setTimeout(() => setClipboardStatus(""), 2500);
  };
  const downloadProposal = () => {
    const path = activeFile?.path || "proposed-change.txt";
    const blob = new Blob([workspace.proposals?.[path] || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = path.split("/").at(-1) || "proposed-change.txt"; anchor.click(); URL.revokeObjectURL(url);
  };
  const continueJourney = () => {
    if (!issue) return;
    setJourney((current) => ({ ...current, stage: 2, selectedIssue: issue, issueId: issue.id, analysis: null, plan: [], planChecks: [], prepChecks: {}, preparationComplete: false, savedToLibrary: false }));
  };

  if (!route) return <div className="issue-workspace issue-workspace-state"><h1>Invalid issue address</h1><p>{routeError}</p><Link to="/explore">Return to issue explorer</Link></div>;
  const currentPath = workspace.currentPath || "";
  const parentPath = currentPath.includes("/") ? currentPath.slice(0, currentPath.lastIndexOf("/")) : "";

  return <main className="issue-workspace">
    <div className="issue-workspace-topbar"><Link to="/explore"><ArrowLeft size={16} /> Issue Explorer</Link><span>{route.owner}/{route.repo} <span aria-hidden="true">/</span> #{route.number}</span></div>
    {loading && <div className="issue-workspace-loading" role="status"><LoaderCircle className="spin" size={19} /> Loading issue and repository data from GitHub…</div>}
    {loadError && <div className="issue-workspace-error" role="alert"><strong>Could not open this issue</strong><p>{loadError}</p><Link to="/explore">Back to Issue Explorer</Link></div>}
    {!loading && issue && <>
      <header className="issue-workspace-heading"><div className="issue-workspace-eyebrow"><span>{issue.state}</span><span>{issue.repository?.full_name || `${route.owner}/${route.repo}`}</span></div><h1>{issue.title}</h1><p className="issue-workspace-subtitle">Issue #{issue.number} opened by <b>{issue.user?.login || "Unknown author"}</b> · created {formatDate(issue.created_at)} · updated {formatDate(issue.updated_at)}</p><div className="issue-workspace-heading-actions"><a className="issue-workspace-secondary-link" href={issue.html_url} target="_blank" rel="noreferrer"><Github size={15} /> View original on GitHub <ExternalLink size={13} /></a><Link className="issue-workspace-primary-link" to="/#journey" onClick={continueJourney}>Continue in Contribution Journey <ChevronRight size={16} /></Link></div></header>
      <div className="issue-workspace-layout">
        <div className="issue-workspace-main-column">
          <section className="issue-workspace-section issue-description-section"><div className="issue-workspace-section-head"><div><span className="issue-workspace-overline">ISSUE #{issue.number}</span><h2>Issue description</h2></div><span className={`issue-workspace-state ${issue.state}`}>{issue.state}</span></div><div className="issue-workspace-labels">{(issue.labels || []).map((label) => <span key={label.id ?? label.name}>{label.name}</span>)}</div><SafeMarkdown className="issue-description-markdown">{issue.body || "This issue has no description."}</SafeMarkdown></section>
          <section className="issue-workspace-section understand-issue-section"><div className="issue-workspace-section-head"><div><span className="issue-workspace-overline">RULE-BASED READING · NO AI USED</span><h2>Understand This Issue</h2></div></div><p className="issue-understanding-lede">{getPlainEnglishSummary(issue.title, issue.body || "")}</p><div className="issue-understanding-grid"><article><h3>What needs to change</h3><p>Address the behavior or request described by the issue. Confirm its acceptance criteria in the repository and discussion before changing code.</p></article><article><h3>Why it matters</h3><p>Resolving the reported problem helps the repository behave more closely to the expectation described by its author.</p></article><article><h3>Expected outcome</h3><p>A focused change that addresses the issue, with relevant checks passing. The issue text may not define every detail.</p></article><article><h3>Technical terms</h3><p>{(issue.labels || []).map((label) => label.name).join(", ") || "No labels were supplied by GitHub."}{languages && Object.keys(languages).length > 0 ? ` · Languages: ${Object.keys(languages).join(", ")}` : ""}</p></article></div><p className="issue-understanding-caveat">Possible challenges: locating the relevant code, confirming edge cases, and checking for regressions. These are general investigation prompts, not claims about this repository.</p></section>
          <section className="issue-workspace-section repository-explorer-section"><div className="issue-workspace-section-head"><div><span className="issue-workspace-overline">PUBLIC REPOSITORY · LIVE FROM GITHUB</span><h2>Explore the Repository</h2><p>{repository?.description || "No repository description was provided."}</p></div>{repository && <a className="issue-workspace-secondary-link" href={repository.html_url} target="_blank" rel="noreferrer">Repository details <ExternalLink size={13} /></a>}</div>
            {languages && totalLanguageBytes > 0 && <div className="repository-languages" aria-label="Repository languages">{Object.entries(languages).sort((a, b) => b[1] - a[1]).map(([name, bytes]) => <span key={name}><i style={{ width: `${Math.max(3, (bytes / totalLanguageBytes) * 100)}%` }} />{name} <small>{Math.round((bytes / totalLanguageBytes) * 100)}%</small></span>)}</div>}
            {auxErrors.repository && <p className="issue-workspace-inline-error">Repository details: {auxErrors.repository}</p>}{auxErrors.languages && <p className="issue-workspace-inline-error">Languages: {auxErrors.languages}</p>}
            <div className="repository-browser"><div className="repository-file-sidebar"><div className="repository-file-toolbar"><div><Folder size={15} /> {pathName(currentPath)}</div><label><Search size={14} /><input value={fileSearch} onChange={(event) => setFileSearch(event.target.value)} placeholder="Filter files" aria-label="Filter repository files" /></label></div><div className="repository-file-list">{currentPath && <button type="button" onClick={() => loadDirectory(parentPath)}><ArrowUp size={15} /> ..</button>}{filteredContents.map((entry) => <button type="button" key={entry.path} onClick={() => entry.type === "dir" ? loadDirectory(entry.path) : openFile(entry)}><span>{entry.type === "dir" ? <Folder size={15} /> : <File size={15} />}{entry.name}</span>{entry.type === "dir" && <ChevronRight size={14} />}</button>)}{!filteredContents.length && <p>{fileBusy ? "Loading files…" : "No matching files in this directory."}</p>}</div></div>
              <div className="repository-file-viewer">{fileBusy && <div className="repository-viewer-state"><LoaderCircle className="spin" size={17} /> Loading repository content…</div>}{fileError && <div className="repository-viewer-state repository-viewer-error">{fileError}</div>}{activeFile && !fileBusy && <><div className="repository-viewer-heading"><div><File size={15} /><span>{activeFile.path}</span><small>{languageExtension(activeFile.path)} · actual repository file</small></div><button type="button" onClick={() => copyText(activeFile.text, "Source copied")}><Copy size={14} /> Copy source</button></div><HighlightedSource text={activeFile.text} path={activeFile.path} /></>}{!activeFile && !fileBusy && !fileError && <div className="repository-viewer-state"><Folder size={19} /> Select a file to read its contents here.</div>}</div></div>
            {auxErrors.contents && <p className="issue-workspace-inline-error">Repository files: {auxErrors.contents}</p>}
            <details className="repository-readme"><summary><BookOpen size={16} /> Read the repository README</summary>{readme ? <SafeMarkdown className="repository-readme-content">{readme.text}</SafeMarkdown> : <p>{auxErrors.readme || "README unavailable."}</p>}</details>
          </section>
          <section className="issue-workspace-section solution-workspace-section"><div className="issue-workspace-section-head"><div><span className="issue-workspace-overline">LOCAL DRAFT · NOT WRITTEN TO GITHUB</span><h2>Let’s Solve This Issue</h2><p>Use this space for implementation notes and a proposed edit. Actual repository files remain unchanged.</p></div></div><label className="solution-notes-label">Implementation notes<textarea value={workspace.notes} onChange={(event) => setWorkspace((current) => ({ ...current, notes: event.target.value }))} placeholder="Record what you found, edge cases to check, and decisions for your local contribution…" rows={5} /></label>{activeFile && <div className="proposal-editor"><div className="proposal-editor-head"><span><Terminal size={15} /> Proposed change · {activeFile.path}</span><div><button type="button" onClick={() => copyText(workspace.proposals?.[activeFile.path] || "", "Proposed change copied")}><Copy size={14} /> Copy</button><button type="button" onClick={downloadProposal}><ArrowDownToLine size={14} /> Download</button></div></div><textarea spellCheck="false" aria-label={`Proposed changes for ${activeFile.path}`} value={workspace.proposals?.[activeFile.path] ?? activeFile.text} onChange={(event) => updateProposal(event.target.value)} /><p>This is a browser-side proposal only. It does not change the repository on GitHub.</p></div>}<Link className="issue-workspace-primary-link" to="/#journey" onClick={continueJourney}>Create a step-by-step plan in Contribution Journey <ChevronRight size={16} /></Link></section>
          <section className="issue-workspace-section issue-comments-section"><div className="issue-workspace-section-head"><div><span className="issue-workspace-overline">GITHUB DISCUSSION</span><h2>Comments <span>({comments.length}{comments.length === 50 ? "+" : ""})</span></h2></div></div>{auxErrors.comments && <p className="issue-workspace-inline-error">{auxErrors.comments}</p>}{!comments.length && !auxErrors.comments && <p>No comments on this issue yet.</p>}{comments.map((comment) => <article className="issue-comment" key={comment.id}><header><b>{comment.user?.login || "Unknown user"}</b><time dateTime={comment.created_at}>{formatDate(comment.created_at)}</time></header><SafeMarkdown>{comment.body || ""}</SafeMarkdown></article>)}</section>
        </div>
        <aside className="issue-workspace-side-column"><section className="issue-checklist-panel"><div className="issue-checklist-heading"><span className="issue-workspace-overline">YOUR LOCAL PROGRESS</span><h2>Contribution checklist</h2><div className="issue-checklist-progress"><span><i style={{ width: `${progress}%` }} /></span><b>{progress}%</b></div></div>{[["UNDERSTANDING", ISSUE_CHECKLIST.slice(0, 3)], ["IMPLEMENTATION", ISSUE_CHECKLIST.slice(3, 6)], ["TESTING", ISSUE_CHECKLIST.slice(6, 9)], ["PULL REQUEST", ISSUE_CHECKLIST.slice(9)]].map(([group, tasks]) => <fieldset className="issue-checklist-group" key={group}><legend>{group}</legend>{tasks.map(([id, label]) => <label key={id} className={workspace.checks?.[id] ? "checked" : ""}><input type="checkbox" checked={Boolean(workspace.checks?.[id])} onChange={() => toggleCheck(id)} /><span className="issue-check-indicator">{workspace.checks?.[id] && <Check size={13} />}</span>{label}</label>)}</fieldset>)}<p className="issue-checklist-saved">Progress saves in this browser for this issue.</p></section><section className="issue-repository-facts"><span className="issue-workspace-overline">REPOSITORY</span><h2>{repository?.full_name || `${route.owner}/${route.repo}`}</h2><dl><div><dt>Default branch</dt><dd>{repository?.default_branch || "Not supplied"}</dd></div><div><dt>Visibility</dt><dd>{repository?.visibility || (repository?.private === false ? "Public" : "Not supplied")}</dd></div><div><dt>Stars</dt><dd>{repository?.stargazers_count?.toLocaleString() ?? "Not supplied"}</dd></div></dl>{languages && <p className="issue-repository-language-list">Languages: {Object.keys(languages).join(", ") || "None returned"}</p>}</section><section className="issue-workspace-disclaimer"><Github size={17} /><p>ContribuGuide reads public GitHub data. Draft notes and code stay in this browser; remote branches and pull requests need a separate Git workflow.</p></section></aside>
      </div>
      {clipboardStatus && <div className="issue-workspace-toast" role="status">{clipboardStatus}<button type="button" aria-label="Dismiss message" onClick={() => setClipboardStatus("")}><X size={14} /></button></div>}
    </>}
  </main>;
}
