import { useState } from "react";
import { Activity, ArrowRight, CircleHelp, Github, LoaderCircle, ShieldCheck } from "lucide-react";
import { useAppState } from "../AppContext.jsx";
import AnalysisResult from "../components/AnalysisResult.jsx";
import { analyzeIssue } from "../services/issueAnalyzer.js";

export default function IssueAnalyzer() {
  const { saved, setSaved, activeResult, setActiveResult, journey } = useAppState();
  const [url, setUrl] = useState(journey.selectedIssue?.html_url || "");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => { event.preventDefault(); setError(""); setBusy(true); try { setActiveResult(await analyzeIssue(url, description)); } catch (issueError) { setError(issueError.message || "Something went wrong. Please try again."); } finally { setBusy(false); } };
  return <div className="page-stack"><div className="page-heading"><div><span className="page-eyebrow">ISSUE ANALYZER</span><h1>Turn an issue into a plan.</h1><p>Paste a public GitHub issue or its description to get a practical starting point.</p></div></div><div className="analyzer-card route-analyzer-card"><div className="card-heading"><div className="card-heading-icon"><Activity size={18} /></div><div><h3>Start with an issue</h3><p>Use a public GitHub issue or paste its details.</p></div><span className="free-tag">FREE</span></div><form onSubmit={submit}><label className="field-label" htmlFor="issue-url">GitHub issue URL <span>OPTIONAL IF PASTING BELOW</span></label><div className="url-field"><Github size={18} /><input id="issue-url" type="url" placeholder="https://github.com/owner/repo/issues/123" value={url} onChange={(event) => setUrl(event.target.value)} /></div><div className="or-divider"><span />or paste the issue details<span /></div><label className="field-label" htmlFor="issue-description">Issue description <span>{url ? "OPTIONAL — FETCHED FROM URL" : "PASTE IF YOU DON’T HAVE A URL"}</span></label><textarea id="issue-description" placeholder="What needs to be fixed or built? Paste the issue title and description here…" rows="5" value={description} onChange={(event) => setDescription(event.target.value)} />{error && <div className="error-message" role="alert"><CircleHelp size={16} />{error}</div>}<div className="form-bottom"><span><ShieldCheck size={14} /> Rule-based analysis. No AI, no account.</span><button className="primary-btn analyze-btn" disabled={busy}>{busy ? <><LoaderCircle className="spin" size={16} /> Analyzing…</> : <>Analyze issue <ArrowRight size={16} /></>}</button></div></form></div>{activeResult && <AnalysisResult result={activeResult} isSaved={saved.some((item) => item.id === activeResult.id)} onSave={() => setSaved((current) => current.some((item) => item.id === activeResult.id) ? current : [{ ...activeResult, savedAt: new Date().toISOString() }, ...current])} />}</div>;
}
