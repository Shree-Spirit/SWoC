import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, Circle, Clipboard, ExternalLink, FileCode2, Github, GitBranch, GitPullRequest, LoaderCircle, RotateCcw, Sparkles, Terminal, TestTube2 } from "lucide-react";
import { Link } from "react-router-dom";
import { getPlainEnglishSummary } from "../issueLanguage.js";
import { analyzeIssue } from "../services/issueAnalyzer.js";
import { useAppState } from "../AppContext.jsx";
import IssueExplorer from "../IssueExplorer.jsx";

const EMPTY_PREP = [
  ["guide", "I reviewed the repository contribution guide."],
  ["scope", "My planned change stays focused on this issue."],
  ["tests", "I know which relevant tests or checks to run."],
  ["docs", "I checked whether documentation needs an update."],
  ["pr", "I can explain the change and link this issue in a pull request."],
];

function repositoryName(issue) {
  return issue?.repository_url?.split("/repos/")[1] || issue?.repository || "";
}

function buildPlan(analysis) {
  const base = [
    ["context", "Read the issue, linked discussion, and repository contribution guide."],
    ["files", "Use issue links and repository search to identify the affected files. File paths are not fetched automatically."],
    ["change", analysis.steps?.[2] || "Make one focused change that addresses the reported problem."],
    ["test", "Add or update a relevant test, then run the repository’s documented checks."],
    ["docs", "Update documentation if the change affects user-facing behavior or setup."],
    ["review", "Review the diff and prepare a pull request that references the issue."],
  ];
  return base.map(([id, title], index) => ({ id, title, phase: index < 2 ? "INVESTIGATE" : index < 4 ? "IMPLEMENT & TEST" : "WRAP UP" }));
}

function importantKeywords(analysis) {
  const ignored = new Set("this that with from into when have what your they then will been issue code need should could would about after before there their while also than than into where make only some more has are was for and but not you all can its this a an the of to in is it on as at by be we our or if do did".split(" "));
  const tokens = `${analysis.title} ${analysis.body}`.toLowerCase().match(/[a-z][a-z0-9_+#.-]{2,}/g) || [];
  const counts = new Map();
  tokens.forEach((token) => { if (!ignored.has(token) && !/^https?/.test(token)) counts.set(token, (counts.get(token) || 0) + 1); });
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6).map(([word]) => word);
}

function ProgressNav({ stage, maxStage, completed, onStage }) {
  const names = ["Discover", "Understand", "Plan", "Contribute"];
  return <nav className="journey-progress" aria-label="Contribution journey stages">{names.map((name, index) => { const number = index + 1; const complete = Boolean(completed[index]); const allowed = number <= maxStage; return <div className="journey-progress-wrap" key={name}><button className={`journey-progress-step ${number === stage ? "current" : ""} ${complete ? "complete" : ""}`} onClick={() => allowed && onStage(number)} disabled={!allowed} aria-current={number === stage ? "step" : undefined}><span className="journey-progress-number">{complete ? <Check size={13} /> : `0${number}`}</span><span className="journey-progress-name">{name}</span></button>{index < names.length - 1 && <span className={`journey-progress-link ${complete ? "complete" : ""}`} />}</div>; })}</nav>;
}

function JourneyIssueSummary({ issue, analysis }) {
  const keywords = useMemo(() => analysis ? importantKeywords(analysis) : [], [analysis]);
  const summary = analysis ? getPlainEnglishSummary(analysis.title, analysis.body) : "";
  return <div className="journey-understand-grid"><article className="journey-pane journey-original"><div className="journey-pane-head"><span><Github size={14} /> ORIGINAL ISSUE</span><span className={`issue-state ${issue.state || "open"}`}>{issue.state || "open"}</span></div><h3>{issue.title}</h3><p className="journey-repo-name">{repositoryName(issue)} · #{issue.number}</p><div className="journey-labels">{(issue.labels || []).map((label) => <span key={label.id || label.name}>{typeof label === "string" ? label : label.name}</span>)}</div><details className="journey-source-details"><summary>Read the full GitHub description</summary><p>{analysis.body || "No description was provided."}</p></details><a className="journey-text-link" href={issue.html_url || analysis.url} target="_blank" rel="noreferrer">Open original issue <ExternalLink size={13} /></a></article><article className="journey-pane journey-explanation"><div className="journey-pane-head"><span><Sparkles size={14} /> RULE-BASED BREAKDOWN</span><span className="estimate-tag">ESTIMATE</span></div><h3>What needs to happen</h3><p className="journey-summary">{summary}</p><div className="journey-data-row"><span>DIFFICULTY</span><b>{analysis.difficulty} <small>estimate</small></b></div><div className="journey-data-row"><span>SKILLS / TECHNOLOGIES</span><div className="journey-token-row">{analysis.skills.map((skill) => <span key={skill}>{skill}</span>)}</div></div><div className="journey-data-row"><span>ISSUE KEYWORDS</span><div className="journey-token-row muted-tokens">{keywords.map((word) => <span key={word}>{word}</span>)}</div></div><p className="journey-transparency">Explanation and skill hints come from issue text rules. No AI model is used.</p></article></div>;
}

function JourneyStageOne({ onStart, saved, setSaved, savedIssueIds }) {
  const saveIssue = (issue) => {
    const item = { id: `gh-${issue.id}`, kind: "github-issue", title: issue.title, source: repositoryName(issue), url: issue.html_url, body: issue.body || "", labels: (issue.labels || []).map((label) => label.name), state: issue.state, createdAt: issue.created_at, savedAt: new Date().toISOString() };
    setSaved((current) => current.some((entry) => entry.id === item.id) ? current : [item, ...current]);
  };
  return <div className="journey-stage-discover"><div className="journey-stage-toolbar"><div><span className="journey-kicker">LIVE FROM GITHUB</span><p>Search real open issues, narrow by an actual label, then choose one to work through.</p></div><Link to="/explore">Open full explorer <ArrowRight size={13} /></Link></div><IssueExplorer journeySelectMode onStartJourney={onStart} onSaveIssue={saveIssue} savedIssueIds={savedIssueIds || saved.map((item) => item.id)} /></div>;
}

function JourneyStagePlan({ journey, update, onContinue, onSave, isSaved }) {
  const complete = journey.planChecks.filter(Boolean).length;
  const progress = journey.plan.length ? Math.round((complete / journey.plan.length) * 100) : 0;
  return <div className="journey-plan-view"><div className="journey-plan-overview"><div><span className="journey-kicker">A PRACTICAL FIRST PASS</span><h3>{journey.selectedIssue.title}</h3><p>{repositoryName(journey.selectedIssue)} · {complete} of {journey.plan.length} tasks complete</p></div><div className="journey-progress-ring" style={{ "--progress": `${progress}%` }}><span>{progress}%</span></div></div><div className="journey-plan-note"><FileCode2 size={16} /><p>File names aren’t fetched from the repository. Start with files linked in the issue, then search the repository for the relevant component, test, or documentation.</p></div><div className="journey-task-list">{journey.plan.map((task, index) => <label className={`journey-task ${journey.planChecks[index] ? "checked" : ""}`} key={task.id}><input type="checkbox" checked={Boolean(journey.planChecks[index])} onChange={(event) => { const checks = [...journey.planChecks]; checks[index] = event.target.checked; update({ planChecks: checks }); }} /><span className="journey-task-check">{journey.planChecks[index] ? <Check size={14} /> : <Circle size={14} />}</span><span className="journey-task-content"><small>{task.phase} / {String(index + 1).padStart(2, "0")}</small><b>{task.title}</b></span></label>)}</div><div className="journey-stage-actions"><button className="journey-button journey-button-quiet" onClick={onSave} disabled={isSaved}>{isSaved ? <><CheckCircle2 size={15} /> Plan saved</> : <><BookOpen size={15} /> Save contribution plan</>}</button><button className="journey-button journey-button-primary" onClick={onContinue}>Prepare to Contribute <ArrowRight size={15} /></button></div></div>;
}

function JourneyStageFour({ journey, update, copyText }) {
  const issue = journey.selectedIssue;
  const repo = repositoryName(issue);
  const [, name] = repo.split("/");
  const number = issue.number || (issue.html_url || "").split("/").pop();
  const cloneUrl = `https://github.com/${repo}.git`;
  const repoFolder = name || "your-repository";
  const commands = `git clone ${cloneUrl}\ncd ${repoFolder}\ngit switch -c contrib/issue-${number}`;
  const prChecklist = EMPTY_PREP.map(([id, label]) => `${journey.prepChecks?.[id] ? "[x]" : "[ ]"} ${label}`).join("\n");
  return <div className="journey-contribute-view"><div className="journey-contribute-title"><span className="contribute-ready-icon"><GitPullRequest size={21} /></span><div><span className="journey-kicker">REAL WORK HAPPENS ON GITHUB</span><h3>{issue.title}</h3><p>{repo} · issue #{number}</p></div></div><div className="journey-outbound-links"><a href={`https://github.com/${repo}`} target="_blank" rel="noreferrer"><Github size={15} /> Open repository <ExternalLink size={13} /></a><a href={issue.html_url} target="_blank" rel="noreferrer"><BookOpen size={15} /> Original issue <ExternalLink size={13} /></a></div><div className="journey-contribute-grid"><section className="journey-command-pane"><div className="journey-pane-head"><span><Terminal size={14} /> GET SET UP</span><button onClick={() => copyText(commands, "Git commands copied") }><Clipboard size={13} /> Copy commands</button></div><p>Clone the repository and create a focused branch for this issue.</p><pre>{commands}</pre><div className="branch-explainer"><GitBranch size={14} /><span>Use the project’s contribution guide for its preferred branch naming convention.</span></div></section><section className="journey-check-pane"><div className="journey-pane-head"><span><CheckCircle2 size={14} /> CONTRIBUTION CHECKLIST</span><span>{Object.values(journey.prepChecks || {}).filter(Boolean).length}/{EMPTY_PREP.length}</span></div>{EMPTY_PREP.map(([id, label]) => <label className="journey-prep-task" key={id}><input type="checkbox" checked={Boolean(journey.prepChecks?.[id])} onChange={(event) => update({ prepChecks: { ...(journey.prepChecks || {}), [id]: event.target.checked } })} /><span>{journey.prepChecks?.[id] ? <Check size={12} /> : <Circle size={12} />}</span>{label}</label>)}<button className="copy-pr-checklist" onClick={() => copyText(prChecklist, "Pull request checklist copied")}><Clipboard size={13} /> Copy pull request checklist</button></section></div><div className={`journey-complete-banner ${journey.preparationComplete ? "is-complete" : ""}`}><div><span>{journey.preparationComplete ? <CheckCircle2 size={18} /> : <TestTube2 size={18} />}</span><div><b>{journey.preparationComplete ? "Preparation marked complete." : "Ready to make the change?"}</b><p>ContribuGuide won’t submit a pull request. Make your changes, run the project checks, and open your PR through GitHub.</p></div></div><button className="journey-button journey-button-primary" onClick={() => update({ preparationComplete: !journey.preparationComplete })}>{journey.preparationComplete ? "Undo completion" : "Mark preparation complete"}</button></div></div>;
}

export default function ContributionJourney() {
  const { journey, setJourney, saved, setSaved } = useAppState();
  const [analysisBusy, setAnalysisBusy] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [clipboardMessage, setClipboardMessage] = useState("");
  const requestFor = useRef("");
  const issue = journey.selectedIssue;
  const maxStage = !issue ? 1 : !journey.analysis ? 2 : !journey.plan?.length ? 2 : 4;
  const isSaved = Boolean(journey.savedToLibrary || (issue && saved.some((item) => item.id === `journey-${issue.id}`)));

  const update = (patch) => setJourney((current) => ({ ...current, ...patch }));
  const selectIssue = (selectedIssue) => {
    setAnalysisError(""); requestFor.current = "";
    setJourney((current) => ({ ...current, selectedIssue, issueId: selectedIssue.id, stage: 2, analysis: null, plan: [], planChecks: [], prepChecks: {}, preparationComplete: false, savedToLibrary: false }));
  };

  useEffect(() => {
    if (!journey.selectedIssue || journey.analysis || journey.stage < 2) return;
    const requestKey = `${journey.selectedIssue.id}-${journey.selectedIssue.updated_at || ""}`;
    if (requestFor.current === requestKey) return;
    requestFor.current = requestKey;
    let cancelled = false;
    setAnalysisBusy(true); setAnalysisError("");
    analyzeIssue(journey.selectedIssue.html_url, journey.selectedIssue.body || "")
      .then((analysis) => { if (!cancelled) setJourney((current) => current.selectedIssue?.id === journey.selectedIssue.id ? { ...current, analysis, plan: current.plan?.length ? current.plan : buildPlan(analysis), planChecks: current.planChecks?.length ? current.planChecks : buildPlan(analysis).map(() => false) } : current); })
      .catch((error) => { if (!cancelled) { setAnalysisError(error.message || "Could not analyze this issue."); requestFor.current = ""; } })
      .finally(() => { if (!cancelled) setAnalysisBusy(false); });
    return () => { cancelled = true; };
  }, [journey.selectedIssue, journey.analysis, journey.stage, setJourney]);

  useEffect(() => {
    if (journey.stage > 1 && journey.selectedIssue) requestAnimationFrame(() => document.getElementById("journey")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [journey.stage, journey.selectedIssue?.id]);

  useEffect(() => {
    if (!journey.savedToLibrary || !issue) return;
    const id = `journey-${issue.id}`;
    const snapshot = { ...journey };
    setSaved((current) => current.map((item) => item.id === id ? { ...item, journeySnapshot: snapshot, stage: journey.stage, progress: journey.plan?.length ? Math.round((journey.planChecks.filter(Boolean).length / journey.plan.length) * 100) : 0 } : item));
  }, [journey, issue, setSaved]);

  const savePlan = () => {
    if (!issue) return;
    const id = `journey-${issue.id}`;
    const item = { id, issueId: issue.id, kind: "contribution-journey", title: issue.title, source: repositoryName(issue), url: issue.html_url, body: journey.analysis?.body || issue.body || "", labels: (issue.labels || []).map((label) => typeof label === "string" ? label : label.name), createdAt: new Date().toISOString(), savedAt: new Date().toISOString(), stage: journey.stage, progress: journey.plan?.length ? Math.round((journey.planChecks.filter(Boolean).length / journey.plan.length) * 100) : 0, journeySnapshot: { ...journey, savedToLibrary: true } };
    setSaved((current) => current.some((entry) => entry.id === id) ? current.map((entry) => entry.id === id ? item : entry) : [item, ...current]);
    update({ savedToLibrary: true });
  };

  const openPlan = () => {
    if (!journey.plan?.length && journey.analysis) {
      const plan = buildPlan(journey.analysis);
      update({ plan, planChecks: plan.map(() => false), stage: 3 });
    } else update({ stage: 3 });
  };

  const copyText = async (text, success) => {
    try { await navigator.clipboard.writeText(text); setClipboardMessage(success); }
    catch { setClipboardMessage("Clipboard access is unavailable. Select and copy the text manually."); }
    window.setTimeout(() => setClipboardMessage(""), 2600);
  };

  const restart = () => {
    if (issue && !window.confirm("Restart this contribution journey? Your saved issue or plan in Saved Issues will remain available.")) return;
    requestFor.current = ""; setAnalysisError(""); setJourney({ stage: 1, selectedIssue: null, analysis: null, plan: [], planChecks: [], prepChecks: {}, preparationComplete: false, savedToLibrary: false });
  };

  return <section id="journey" className="live-journey">
    <div className="journey-section-heading"><div><span className="journey-kicker">A LIVE CONTRIBUTION WORKSPACE / 01—04</span><h2>From “I found an issue”<br />to <em>“I’m ready to help.”</em></h2><p>Don’t just read the steps. Work through them with a real GitHub issue, a plain-language breakdown, and a plan you can keep.</p></div><button className="journey-restart" onClick={restart}><RotateCcw size={13} /> Restart journey</button></div>
    <ProgressNav stage={journey.stage} maxStage={maxStage} completed={[Boolean(issue), Boolean(journey.analysis), Boolean(journey.plan?.length && journey.planChecks.length === journey.plan.length && journey.planChecks.every(Boolean)), Boolean(journey.preparationComplete)]} onStage={(stage) => update({ stage })} />
    <div className="journey-workspace" key={journey.stage}>
      {journey.stage === 1 && <><div className="journey-stage-heading"><span>STAGE 01 / DISCOVER AN ISSUE</span><h3>Find something worth fixing.</h3><p>Start with a public issue that interests you. Search terms and available labels query GitHub directly.</p></div><JourneyStageOne onStart={selectIssue} saved={saved} setSaved={setSaved} savedIssueIds={saved.map((item) => item.id)} /></>}
      {journey.stage === 2 && issue && <><div className="journey-stage-heading"><span>STAGE 02 / UNDERSTAND THE ISSUE</span><h3>Understand what needs to be done.</h3><p>A clearer read on the request, the likely skills involved, and what the issue is actually asking for.</p></div>{analysisBusy && <div className="journey-analysis-loading"><LoaderCircle size={17} className="spin" /> Reading the issue from GitHub and preparing a transparent breakdown…</div>}{analysisError && <div className="journey-analysis-error" role="alert"><p>{analysisError}</p><button className="journey-button journey-button-quiet" onClick={() => { setAnalysisError(""); requestFor.current = ""; setJourney((current) => ({ ...current, analysis: null })); }}>Try analysis again</button></div>}{journey.analysis && <JourneyIssueSummary issue={issue} analysis={journey.analysis} />}<div className="journey-stage-actions"><button className="journey-button journey-button-quiet" onClick={() => update({ stage: 1 })}><ArrowLeft size={14} /> Back to issues</button><div className="journey-actions-right"><Link className="journey-button journey-button-quiet" to="/analyzer">Open full analyzer <ExternalLink size={13} /></Link><button className="journey-button journey-button-primary" onClick={openPlan} disabled={!journey.analysis}>Create My Contribution Plan <ArrowRight size={14} /></button></div></div></>}
      {journey.stage === 3 && issue && journey.analysis && <><div className="journey-stage-heading"><span>STAGE 03 / CREATE A CONTRIBUTION PLAN</span><h3>Turn understanding into action.</h3><p>Check off each task as you investigate. Your progress is saved automatically on this device.</p></div><JourneyStagePlan journey={journey} update={update} onContinue={() => { if (!journey.prepChecks || !Object.keys(journey.prepChecks).length) update({ prepChecks: Object.fromEntries(EMPTY_PREP.map(([id]) => [id, false])) }); update({ stage: 4 }); }} onSave={savePlan} isSaved={isSaved} /><div className="journey-stage-actions journey-back-actions"><button className="journey-button journey-button-quiet" onClick={() => update({ stage: 2 })}><ArrowLeft size={14} /> Back to understanding</button></div></>}
      {journey.stage === 4 && issue && journey.plan?.length > 0 && <><div className="journey-stage-heading"><span>STAGE 04 / CONTRIBUTE</span><h3>Make your contribution count.</h3><p>Get your local setup ready, review the final checklist, and continue the work on GitHub.</p></div><JourneyStageFour journey={journey} update={update} copyText={copyText} /><div className="journey-stage-actions journey-back-actions"><button className="journey-button journey-button-quiet" onClick={() => update({ stage: 3 })}><ArrowLeft size={14} /> Back to plan</button>{!isSaved && <button className="journey-button journey-button-quiet" onClick={savePlan}><BookOpen size={14} /> Save this journey</button>}</div></>}
      {clipboardMessage && <div className="journey-copy-toast" role="status">{clipboardMessage}</div>}
    </div>
    <div className="journey-state-foot"><span><span className="journey-save-dot" /> Journey progress saves automatically</span>{issue && <span>Currently working on <b>{issue.title}</b></span>}</div>
  </section>;
}
