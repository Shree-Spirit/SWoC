import { ArrowRight, Bookmark, ExternalLink, Github, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAppState } from "../AppContext.jsx";

export default function SavedIssues() {
  const { saved, setSaved, setActiveResult, setJourney, journey } = useAppState();
  const navigate = useNavigate();
  const resumeJourney = (item) => {
    const snapshot = item.journeySnapshot || (journey.selectedIssue?.id === item.issueId ? journey : null);
    if (snapshot) setJourney(snapshot);
    navigate("/#journey");
  };
  const removeItem = (item) => {
    setSaved((current) => current.filter((entry) => entry.id !== item.id));
    if (item.kind === "contribution-journey" && journey.selectedIssue?.id === item.issueId) setJourney((current) => ({ ...current, savedToLibrary: false }));
  };
  return <div className="page-stack"><div className="page-heading"><div><span className="page-eyebrow">YOUR LIBRARY</span><h1>Saved issues and plans.</h1><p>Your saved items are stored in this browser and stay available when you return.</p></div><Link className="primary-btn" to="/explore">Find issues <ArrowRight size={16} /></Link></div>{saved.length ? <div className="saved-page-list">{saved.map((item) => <article className="saved-page-card" key={item.id}><div className="saved-page-icon"><Github size={17} /></div><div className="saved-page-content"><div className="saved-page-meta"><span>{item.kind === "github-issue" ? "GitHub issue" : item.kind === "contribution-journey" ? "Contribution journey" : "Contribution plan"}</span><span>Saved {new Date(item.savedAt || item.createdAt).toLocaleDateString()}</span></div><h2>{item.title}</h2><p>{item.source || "Pasted description"}{item.difficulty ? ` · ${item.difficulty}` : ""}{item.kind === "contribution-journey" ? ` · Stage ${item.stage || item.journeySnapshot?.stage || 1} of 4 · ${item.progress || 0}% plan progress` : ""}</p>{item.labels?.length > 0 && <div className="explorer-labels">{item.labels.map((label) => <span className="explorer-label" key={label}>{label}</span>)}</div>}</div><div className="saved-page-actions">{item.url && <a className="secondary-btn" href={item.url} target="_blank" rel="noreferrer">Open on GitHub <ExternalLink size={13} /></a>}{item.kind === "contribution-journey" ? <button className="secondary-btn" onClick={() => resumeJourney(item)}>Resume journey <ArrowRight size={13} /></button> : item.kind !== "github-issue" && <button className="secondary-btn" onClick={() => { setActiveResult(item); navigate("/analyzer"); }}>Open plan <ArrowRight size={13} /></button>}<button className="delete-btn" title="Remove saved item" aria-label={`Remove ${item.title}`} onClick={() => removeItem(item)}><Trash2 size={16} /></button></div></article>)}</div> : <div className="saved-empty"><span className="empty-icon"><Bookmark size={20} /></span><div><h2>Your saved list is empty.</h2><p>Save an issue from Explore or save a contribution plan from the analyzer.</p></div><div><Link className="primary-btn" to="/explore">Explore issues <ArrowRight size={15} /></Link></div></div>}</div>;
}
