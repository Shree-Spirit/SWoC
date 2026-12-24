import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Code2,
  ExternalLink,
  Github,
  Lightbulb,
  ListChecks,
  LoaderCircle,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { getPlainEnglishSummary } from "./issueLanguage.js";
import IssueExplorer from "./IssueExplorer.jsx";
const STORE = "contribuguide.analyses.v1";
const readSaved = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "[]");
  } catch {
    return [];
  }
};
const makeId = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
function parseIssueUrl(value) {
  let u;
  try {
    u = new URL(value.trim());
  } catch {
    throw Error(
      "Enter a complete GitHub issue URL, such as https://github.com/owner/repo/issues/123.",
    );
  }
  const p = u.pathname.split("/").filter(Boolean);
  if (
    u.hostname.toLowerCase() !== "github.com" ||
    p.length < 4 ||
    p[2] !== "issues" ||
    !/^\d+$/.test(p[3])
  )
    throw Error(
      "That URL does not look like a GitHub issue. Use github.com/owner/repo/issues/123.",
    );
  return {
    owner: p[0],
    repo: p[1],
    number: p[3],
    canonical: `https://github.com/${p[0]}/${p[1]}/issues/${p[3]}`,
  };
}
function analyzeText(title, body, url, source) {
  const text = `${title} ${body}`,
    rules = [
      ["React", /react|jsx|component|hook/i],
      ["JavaScript", /javascript|typescript|\.js\b|\.ts\b|frontend|front-end/i],
      ["CSS & styling", /css|style|layout|responsive|tailwind/i],
      ["Accessibility", /accessibility|a11y|screen reader|keyboard/i],
      ["Testing", /test|spec|coverage|regression/i],
      ["API integration", /api|endpoint|request|fetch|backend|server/i],
      ["Documentation", /readme|docs?|documentation|guide/i],
      ["Python", /python|\.py\b|django|flask/i],
      ["Data & databases", /database|sql|query|schema|migration/i],
      ["Build tooling", /vite|webpack|build|bundler|config/i],
    ],
    skills = rules
      .filter(([, r]) => r.test(text))
      .map(([s]) => s)
      .slice(0, 5),
    complexity = (
      text.match(
        /refactor|architecture|performance|security|migration|multiple|complex/gi,
      ) || []
    ).length,
    small = (
      text.match(/typo|spelling|documentation|copy|label|color|colour/gi) || []
    ).length;
  return {
    id: makeId(),
    title: title || "Manual issue analysis",
    body: body.trim(),
    url: url || "",
    source,
    difficulty:
      small && complexity === 0
        ? "Beginner"
        : complexity >= 2 || text.length > 1800
          ? "Advanced"
          : "Intermediate",
    skills: skills.length
      ? skills
      : ["Repository exploration", "Clear communication"],
    steps: [
      `Read the issue and any linked context in ${source}.`,
      "Find the relevant code, configuration, or documentation in the repository.",
      `Make a focused change that addresses: ${title || "the reported issue"}.`,
      "Run the project checks that cover the changed area and review the diff.",
      "Open a pull request that links this issue and explains the change.",
    ],
    createdAt: new Date().toISOString(),
  };
}
async function analyzeIssue(input, description) {
  if (input.trim()) {
    const p = parseIssueUrl(input);
    let response;
    try {
      response = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(p.owner)}/${encodeURIComponent(p.repo)}/issues/${p.number}`,
        { headers: { Accept: "application/vnd.github+json" } },
      );
    } catch {
      throw Error(
        "Could not reach GitHub. Check your connection and try again, or paste the issue description below.",
      );
    }
    if (response.status === 404)
      throw Error(
        "Issue not found. It may be private, deleted, or the URL may be incorrect.",
      );
    if (response.status === 403 || response.status === 429)
      throw Error(
        "GitHub API rate limit reached. Try later, or paste the issue description below.",
      );
    if (!response.ok)
      throw Error(
        `GitHub returned an error (${response.status}). Try again or paste the issue description below.`,
      );
    const i = await response.json();
    if (i.pull_request)
      throw Error(
        "That URL points to a pull request, not an issue. Enter an issue URL instead.",
      );
    return analyzeText(
      i.title,
      i.body || "No description was provided for this issue.",
      i.html_url || p.canonical,
      `${p.owner}/${p.repo}`,
    );
  }
  if (!description.trim())
    throw Error(
      "Paste an issue description or enter a public GitHub issue URL to get started.",
    );
  const title =
    description
      .trim()
      .split("\n")
      .find((x) => x.trim())
      ?.replace(/^#+\s*/, "")
      .slice(0, 100) || "Manual issue analysis";
  return analyzeText(title, description, "", "Pasted description");
}
function Logo() {
  return (
    <a href="#top" className="brand" aria-label="ContribuGuide home">
      <span className="brand-icon">
        <Code2 size={19} />
      </span>
      <span>
        contribu<span className="brand-accent">guide</span>
      </span>
    </a>
  );
}
function Difficulty({ level }) {
  return (
    <span className={`difficulty ${level.toLowerCase()}`}>
      <i /> {level}
    </span>
  );
}
function AnalysisResult({ result, isSaved, onSave }) {
  const simple = getPlainEnglishSummary(result.title, result.body);
  return (
    <section className="result-card" aria-live="polite">
      <div className="result-top">
        <div>
          <div className="eyebrow">
            <Sparkles size={13} /> YOUR ISSUE BREAKDOWN
          </div>
          <h2>{result.title}</h2>
          <div className="result-meta">
            <span>
              <Github size={14} />
              {result.source}
            </span>
            {result.url && (
              <a href={result.url} target="_blank" rel="noreferrer">
                View issue <ExternalLink size={13} />
              </a>
            )}
            <Difficulty level={result.difficulty} />
          </div>
        </div>
        <button
          className={`save-btn ${isSaved ? "saved" : ""}`}
          onClick={onSave}
        >
          {isSaved ? (
            <>
              <Check size={16} /> Saved
            </>
          ) : (
            <>
              <Bookmark size={16} /> Save plan
            </>
          )}
        </button>
      </div>
      <div className="result-grid">
        <div className="result-section">
          <div className="section-heading">
            <span className="section-icon lavender">
              <Lightbulb size={17} />
            </span>
            <h3>In plain English</h3>
          </div>
          <p className="plain-summary">{simple}</p>
          {result.body.trim() && (
            <details className="original-details">
              <summary>Read the original issue description</summary>
              <p>{result.body}</p>
            </details>
          )}
        </div>
        <div className="result-section">
          <div className="section-heading">
            <span className="section-icon mint">
              <Target size={17} />
            </span>
            <h3>Skills to bring</h3>
          </div>
          <div className="skill-list">
            {result.skills.map((s) => (
              <span className="skill" key={s}>
                {s}
              </span>
            ))}
          </div>
          <p className="muted-note">
            Suggested from issue text. Check the repository guide for exact
            requirements.
          </p>
        </div>
      </div>
      <div className="result-section plan-section">
        <div className="section-heading">
          <span className="section-icon peach">
            <ListChecks size={17} />
          </span>
          <h3>Your contribution plan</h3>
        </div>
        <ol className="plan-list">
          {result.steps.map((s, i) => (
            <li key={s}>
              <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="result-section checklist-section">
        <div className="section-heading">
          <span className="section-icon blue">
            <ClipboardCheck size={17} />
          </span>
          <h3>Pull request checklist</h3>
        </div>
        <div className="check-grid">
          {[
            "I followed the repository contribution guide",
            "My changes stay focused on this issue",
            "I ran relevant tests or checks",
            "I explained and linked the issue in my PR",
          ].map((x) => (
            <label key={x}>
              <input type="checkbox" />
              <span>{x}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="transparent-note">
        <ShieldCheck size={16} />
        <span>
          <strong>Transparent by design.</strong> This plan uses simple rules
          and issue keywords—no AI model is involved.
        </span>
      </div>
    </section>
  );
}
function SavedCard({ item, onOpen, onDelete }) {
  return (
    <article className="saved-card">
      <button className="saved-main" onClick={onOpen}>
        <span className="saved-icon">
          <Github size={16} />
        </span>
        <span className="saved-copy">
          <strong>{item.title}</strong>
          <small>
            {item.source} · {new Date(item.createdAt).toLocaleDateString()}
          </small>
        </span>
        <Difficulty level={item.difficulty} />
        <ChevronRight className="saved-chevron" size={17} />
      </button>
      <button
        className="delete-btn"
        title="Delete saved plan"
        aria-label={`Delete ${item.title}`}
        onClick={onDelete}
      >
        <Trash2 size={16} />
      </button>
    </article>
  );
}
function App() {
  const [url, setUrl] = useState(""),
    [description, setDescription] = useState(""),
    [result, setResult] = useState(null),
    [saved, setSaved] = useState(readSaved),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [mobile, setMobile] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(saved));
    } catch {
      setError(
        "Your browser could not save data locally. Check your storage settings.",
      );
    }
  }, [saved]);
  useEffect(() => {
    if (result)
      requestAnimationFrame(() =>
        document
          .getElementById("analysis")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
  }, [result]);
  const isSaved = useMemo(
    () => result && saved.some((x) => x.id === result.id),
    [result, saved],
  );
  const go = () => {
    setMobile(false);
    document.getElementById("analyzer")?.scrollIntoView({ behavior: "smooth" });
  };
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      setResult(await analyzeIssue(url, description));
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div id="top" className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <Logo />
          <nav className={mobile ? "nav-links nav-open" : "nav-links"}>
            <a href="#explore-issues" onClick={() => setMobile(false)}>Explore issues</a>
            <a href="#how-it-works" onClick={() => setMobile(false)}>
              How it works
            </a>
            <a href="#dashboard" onClick={() => setMobile(false)}>
              Your plans{" "}
              {saved.length > 0 && (
                <span className="nav-count">{saved.length}</span>
              )}
            </a>
            <button className="nav-cta" onClick={go}>
              Analyze an issue <ArrowRight size={15} />
            </button>
          </nav>
          <button
            className="mobile-menu"
            aria-label="Toggle navigation"
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="hero-pill">
              <span className="status-dot" /> A better first step into open
              source
            </div>
            <h1>
              Make your next
              <br />
              <span>contribution count.</span>
            </h1>
            <p className="hero-lead">
              Open source issues can feel like a lot to untangle. Get a clear,
              practical plan before you write your first line of code.
            </p>
            <div className="hero-actions">
              <button className="primary-btn" onClick={go}>
                Break down an issue <ArrowRight size={17} />
              </button>
              <a className="text-link" href="#how-it-works">
                See how it works <ArrowDown size={15} />
              </a>
            </div>
            <div className="hero-proof">
              <span className="proof-icon">
                <ShieldCheck size={16} />
              </span>
              <span>Free to use</span>
              <i />
              <span>No account required</span>
              <i />
              <span>Plans stay on your device</span>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="visual-glow" />
            <div className="floating-badge badge-top">
              <span className="badge-spark">
                <Sparkles size={14} />
              </span>
              Clear next steps
            </div>
            <div className="mock-card">
              <div className="mock-top">
                <div className="mock-window">
                  <i />
                  <i />
                  <i />
                </div>
                <span>ISSUE BREAKDOWN</span>
                <span className="mock-github">
                  <Github size={15} />
                </span>
              </div>
              <div className="mock-repo">CONTRIBUTION WORKSPACE</div>
              <div className="mock-title">
                A clear path from issue
                <br />
                to pull request
              </div>
              <div className="mock-label-row">
                <span className="mock-label beginner">
                  <i /> Beginner
                </span>
                <span className="mock-label">Issue context</span>
                <span className="mock-label">Plan steps</span>
              </div>
              <div className="mock-divider" />
              <div className="mock-plan-heading">
                <span className="mini-plan-icon">
                  <ListChecks size={14} />
                </span>
                <b>Your contribution plan</b>
              </div>
              {["wide", "mid", "short"].map((c, i) => (
                <div className="mock-step" key={c}>
                  <span>0{i + 1}</span>
                  <div className={`mock-line ${c}`} />
                </div>
              ))}
              <div className="mock-footer">
                <span>
                  <CheckCircle2 size={14} /> Ready when you are
                </span>
                <span className="mock-footer-arrow">
                  <ArrowRight size={14} />
                </span>
              </div>
            </div>
            <div className="floating-badge badge-bottom">
              <span className="badge-check">
                <Check size={14} />
              </span>
              One step at a time
            </div>
          </div>
        </section>
        <section className="value-strip">
          <div>
            <span className="value-icon lavender">
              <Search size={17} />
            </span>
            <span>
              <b>Understand the issue</b>
              <small>Plain language, less guesswork</small>
            </span>
          </div>
          <div>
            <span className="value-icon mint">
              <Target size={17} />
            </span>
            <span>
              <b>Know where to start</b>
              <small>A plan you can actually follow</small>
            </span>
          </div>
          <div>
            <span className="value-icon peach">
              <Bookmark size={17} />
            </span>
            <span>
              <b>Keep your progress</b>
              <small>Your saved plans, on your device</small>
            </span>
          </div>
        </section>
        <section id="analyzer" className="analyzer-section">
          <div className="section-intro">
            <div className="eyebrow">
              <span className="eyebrow-line" /> ISSUE ANALYZER
            </div>
            <h2>
              Every great contribution
              <br className="desktop-break" /> starts with a{" "}
              <span>clear plan.</span>
            </h2>
            <p>
              Paste a public GitHub issue link or its description. We’ll help
              you find your footing.
            </p>
          </div>
          <div className="analyzer-card">
            <div className="card-heading">
              <div className="card-heading-icon">
                <Activity size={18} />
              </div>
              <div>
                <h3>Start with an issue</h3>
                <p>Use a public GitHub issue or paste the description.</p>
              </div>
              <span className="free-tag">FREE</span>
            </div>
            <form onSubmit={submit}>
              <label className="field-label" htmlFor="issue-url">
                GitHub issue URL <span>OPTIONAL IF PASTING BELOW</span>
              </label>
              <div className="url-field">
                <Github size={18} />
                <input
                  id="issue-url"
                  type="url"
                  placeholder="https://github.com/owner/repo/issues/123"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
                {url && (
                  <button
                    type="button"
                    className="clear-input"
                    aria-label="Clear URL"
                    onClick={() => setUrl("")}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
              <div className="or-divider">
                <span />
                or paste the issue details
                <span />
              </div>
              <label className="field-label" htmlFor="issue-description">
                Issue description
                <span>
                  {url
                    ? "OPTIONAL — FETCHED FROM URL"
                    : "PASTE IF YOU DON'T HAVE A URL"}
                </span>
              </label>
              <textarea
                id="issue-description"
                placeholder="What needs to be fixed or built? Paste the issue title and description here…"
                rows="5"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {error && (
                <div className="error-message" role="alert">
                  <CircleHelp size={16} />
                  {error}
                </div>
              )}
              <div className="form-bottom">
                <span>
                  <ShieldCheck size={14} /> Rule-based analysis. No AI, no
                  account.
                </span>
                <button className="primary-btn analyze-btn" disabled={busy}>
                  {busy ? (
                    <>
                      <LoaderCircle className="spin" size={16} /> Analyzing…
                    </>
                  ) : (
                    <>
                      Analyze issue <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
          {result && (
            <div id="analysis" className="analysis-anchor">
              <AnalysisResult
                result={result}
                isSaved={isSaved}
                onSave={() =>
                  setSaved((s) =>
                    s.some((x) => x.id === result.id) ? s : [result, ...s],
                  )
                }
              />
            </div>
          )}
        </section>
        <IssueExplorer />
        <section id="how-it-works" className="how-section">
          <div className="how-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> A SIMPLE START
              </div>
              <h2>
                From “where do I begin?”
                <br />
                to <span>“I’ve got this.”</span>
              </h2>
            </div>
            <p>
              Good contributions don’t require knowing everything upfront. Just
              a place to begin.
            </p>
          </div>
          <div className="how-grid">
            {[
              [
                "01",
                <Github size={20} />,
                "Bring an issue",
                "Paste a public GitHub issue link or its description. No sign-up, no setup.",
                "lavender",
              ],
              [
                "02",
                <Lightbulb size={20} />,
                "Get a clearer picture",
                "See a plain-language summary, a difficulty estimate, and skills to explore.",
                "mint",
              ],
              [
                "03",
                <ListChecks size={20} />,
                "Take your next step",
                "Follow a practical contribution plan, then save it for when you’re ready.",
                "peach",
              ],
            ].map(([n, icon, title, copy, color]) => (
              <article key={n}>
                <span className="how-number">{n}</span>
                <div className={`how-icon ${color}`}>{icon}</div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="dashboard" className="dashboard-section">
          <div className="dashboard-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> YOUR WORKSPACE
              </div>
              <h2>
                Plans worth <span>coming back to.</span>
              </h2>
              <p>Your saved contribution plans live in this browser.</p>
            </div>
            <button className="secondary-btn" onClick={go}>
              <span>+</span> Analyze another issue
            </button>
          </div>
          {saved.length ? (
            <div className="saved-list">
              {saved.map((item) => (
                <SavedCard
                  key={item.id}
                  item={item}
                  onOpen={() => {
                    setResult(item);
                  }}
                  onDelete={() =>
                    setSaved((s) => s.filter((x) => x.id !== item.id))
                  }
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">
                <Bookmark size={20} />
              </div>
              <div>
                <h3>Your saved plans will show up here</h3>
                <p>Analyze an issue and save the plan to pick it up later.</p>
              </div>
              <button onClick={go}>
                Get started <ArrowRight size={15} />
              </button>
            </div>
          )}
        </section>
        <section className="closing-cta">
          <div className="closing-spark">
            <Sparkles size={18} />
          </div>
          <div>
            <h2>Make space for your first contribution.</h2>
            <p>
              A little clarity goes a long way. Start with an issue that
              interests you.
            </p>
          </div>
          <button onClick={go}>
            Find your first step <ArrowRight size={16} />
          </button>
        </section>
      </main>
      <footer className="site-footer">
        <Logo />
        <span>Built for the people who make open source better.</span>
        <a href="https://github.com" target="_blank" rel="noreferrer">
          Open source starts here <ExternalLink size={13} />
        </a>
      </footer>
    </div>
  );
}
export default App;

