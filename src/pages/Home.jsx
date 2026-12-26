import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Braces,
  Check,
  Compass,
  FileCode2,
  Github,
  GitPullRequest,
  Lightbulb,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import IssueExplorer from "../IssueExplorer.jsx";
import Reveal from "../components/Reveal.jsx";
import ContributionJourney from "../components/ContributionJourney.jsx";

export default function Home() {
  return (
    <div className="public-home">
      <header className="public-header">
        <Link className="brand" to="/" aria-label="ContribuGuide home">
          <span className="brand-glyph">
            <Braces size={18} />
          </span>
          <span>
            contribu<span className="brand-accent">guide</span>
          </span>
        </Link>
        <div className="public-header-center">
          <span className="nav-kicker">THE OPEN SOURCE FIELD GUIDE</span>
        </div>
        <nav>
          <a href="#discover">Explore</a>
          <a href="#journey">The journey</a>
          <Link to="/about">About</Link>
          <Link className="public-nav-cta" to="/dashboard">
            Open workspace <ArrowRight size={14} />
          </Link>
        </nav>
      </header>

      <main>
        <section className="home-hero">
          <div className="home-hero-copy">
            <div className="hero-index">
              <span className="hero-index-dot" /> A TOOLKIT FOR OPEN SOURCE
              CONTRIBUTORS <span className="hero-index-rule" />
            </div>
            <h1>
              Your next open-source contribution <em>starts here.</em>
            </h1>
            <p>
              Discover real GitHub issues, understand unfamiliar codebases, and
              turn your curiosity into meaningful contributions.
            </p>
            <div className="home-hero-actions">
              <Link className="action-primary" to="/explore">
                Explore open issues <ArrowRight size={16} />
              </Link>
              <Link className="action-secondary" to="/analyzer">
                <span className="secondary-icon">
                  <Sparkles size={15} />
                </span>{" "}
                Analyze an issue
              </Link>
            </div>
            <div className="hero-footnote">
              <ShieldCheck size={14} />
              <span>
                The landing page is open to everyone. Email verification unlocks
                your workspace.
              </span>
            </div>
          </div>
          <div
            className="discovery-art"
            aria-label="A visual map of the contribution journey"
          >
            <div className="art-topline">
              <span>CONTRIBUTION ROUTE</span>
              <span>MAP / 001</span>
            </div>
            <div className="art-grid">
              <div className="art-track">
                <span className="track-label">FROM ISSUE</span>
                <div className="track-line">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <span className="track-label">TO PULL REQUEST</span>
              </div>
              <Link className="art-node issue-node" to="/explore">
                <span className="node-number">01 / DISCOVER</span>
                <div className="node-title-row">
                  <span className="node-glyph">
                    <Github size={16} />
                  </span>
                  <span className="node-live">OPEN SOURCE</span>
                </div>
                <strong>Find a place to start.</strong>
                <div className="node-chip-row">
                  <span className="demo-chip bug-chip">bug</span>
                  <span className="demo-chip docs-chip">documentation</span>
                  <span className="demo-chip first-chip">good first issue</span>
                </div>
              </Link>
              <Link className="art-node understand-node" to="/analyzer">
                <span className="node-number">02 / UNDERSTAND</span>
                <div className="understand-visual">
                  <span>?</span>
                  <div>
                    <i />
                    <i />
                    <i />
                  </div>
                  <ArrowRight size={17} />
                </div>
                <strong>Make the unfamiliar legible.</strong>
              </Link>
              <Link className="art-node plan-node" to="/analyzer">
                <span className="node-number">03 / PLAN</span>
                <div className="plan-checks">
                  <span>
                    <Check size={12} /> Find the right files
                  </span>
                  <span>
                    <Check size={12} /> Choose a small first change
                  </span>
                </div>
                <strong>Turn context into next steps.</strong>
              </Link>
              <Link className="art-node done-node" to="/saved">
                <span className="node-number">04 / CONTRIBUTE</span>
                <span className="done-icon">
                  <GitPullRequest size={17} />
                </span>
                <strong>Ship something useful.</strong>
              </Link>
            </div>
            <div className="art-bottomline">
              <span>AN OPEN ROUTE, BUILT ONE STEP AT A TIME</span>
              <ArrowDownRight size={17} />
            </div>
          </div>
          <a className="hero-scroll-cue" href="#discover">
            <span>SCROLL TO EXPLORE</span>
            <ArrowDownRight size={14} />
          </a>
        </section>

        <section id="discover" className="home-discovery">
          <Reveal>
            <div className="section-overline">
              <span>01 — ISSUE DISCOVERY</span>
              <span>REAL ISSUES / PUBLIC REPOSITORIES</span>
            </div>
            <div className="section-title-row">
              <h2>
                Find something
                <br />
                <em>worth fixing.</em>
              </h2>
              <p>
                Browse the open source issue queue by the work you want to do.
                Every result below comes from GitHub, with labels pulled from
                the issue itself.
              </p>
            </div>
          </Reveal>
          <Reveal className="discovery-live-wrap">
            <IssueExplorer compact />
            <Link className="home-explore-link" to="/explore">
              Open the full issue explorer <ArrowRight size={14} />
            </Link>
          </Reveal>
        </section>

        <ContributionJourney />

        <section className="code-understanding">
          <Reveal>
            <div className="section-overline">
              <span>03 — UNDERSTAND THE CODE</span>
              <span>AN EXAMPLE WALKTHROUGH / NOT LIVE REPOSITORY DATA</span>
            </div>
            <div className="code-section-heading">
              <h2>
                Less staring at the issue.
                <br />
                <em>More knowing where to look.</em>
              </h2>
              <p>
                ContribuGuide turns issue language into a plain explanation and
                a first investigation plan. Here’s an illustrative example of
                that shift.
              </p>
            </div>
          </Reveal>
          <Reveal className="code-workbench-wrap">
            <div className="code-workbench">
              <div className="workbench-rail">
                <span className="rail-logo">
                  <Braces size={16} />
                </span>
                <span className="rail-active">
                  <Search size={15} />
                </span>
                <span>
                  <FileCode2 size={15} />
                </span>
                <span>
                  <BookOpen size={15} />
                </span>
                <span className="rail-bottom">
                  <Target size={15} />
                </span>
              </div>
              <div className="workbench-issue">
                <div className="workbench-pane-head">
                  <span>EXAMPLE ISSUE</span>
                  <span className="example-tag">ILLUSTRATIVE ONLY</span>
                </div>
                <div className="issue-example-label">
                  <span className="tiny-state" /> bug <span>·</span> frontend
                </div>
                <h3>
                  Search input loses its value when returning to the results
                  page
                </h3>
                <p>
                  When someone opens a result and goes back, the search field is
                  empty. The issue asks for the previous query to remain
                  available.
                </p>
                <div className="example-language">
                  <span className="language-dot" /> TypeScript{" "}
                  <span className="language-dot language-dot-2" /> React{" "}
                  <span className="language-dot language-dot-3" /> Browser state
                </div>
              </div>
              <div className="workbench-explanation">
                <div className="workbench-pane-head">
                  <span>PLAIN ENGLISH</span>
                  <span className="explain-mark">
                    <Lightbulb size={13} />
                  </span>
                </div>
                <p className="explanation-quote">
                  “Keep the search state alive when the user moves between a
                  result and the list.”
                </p>
                <div className="workbench-divider" />
                <span className="workbench-subhead">
                  A FIRST INVESTIGATION PLAN
                </span>
                <ol>
                  <li>
                    <span>01</span>Find where the query is stored.
                  </li>
                  <li>
                    <span>02</span>Trace navigation between list and detail.
                  </li>
                  <li>
                    <span>03</span>Check existing back-navigation behavior.
                  </li>
                </ol>
                <div className="file-hint">
                  <FileCode2 size={14} />
                  <span>
                    <b>Suggested files</b>
                    <small>
                      Not scanned. Start with the search and routing components
                      in the target repository.
                    </small>
                  </span>
                </div>
              </div>
              <div className="workbench-status">
                <span>
                  <span className="status-led" /> EXAMPLE MODE
                </span>
                <span>NO REPOSITORY FILES WERE FETCHED</span>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="open-to-everyone">
          <div className="statement-index">
            <span>04 — WHY WE’RE HERE</span>
            <span>OPEN SOURCE / OPEN DOOR</span>
          </div>
          <Reveal>
            <div className="statement-layout">
              <h2>
                Open source should feel <em>open to everyone.</em>
              </h2>
              <div className="statement-copy">
                <p className="statement-lede">
                  The hardest part of contributing is often knowing where to
                  begin.
                </p>
                <p>
                  ContribuGuide gives beginners a first foothold, helps
                  experienced developers find projects that spark curiosity, and
                  gives maintainers a clearer path from “someone should fix
                  this” to meaningful participation.
                </p>
                <Link to="/about">
                  More about the project <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </Reveal>
          <div className="audience-line">
            <span>
              <b>01</b> Beginners finding a first win
            </span>
            <span>
              <b>02</b> Developers exploring new code
            </span>
            <span>
              <b>03</b> Maintainers welcoming help
            </span>
          </div>
        </section>

        <footer className="public-footer">
          <div className="footer-main">
            <Link className="brand footer-brand" to="/">
              <span className="brand-glyph">
                <Braces size={17} />
              </span>
              <span>
                contribu<span className="brand-accent">guide</span>
              </span>
            </Link>
            <p>
              Find your issue. Understand the code.
              <br />
              Make your contribution count.
            </p>
            <a
              className="footer-repo"
              href="https://github.com/Shree-Spirit/SWoC"
              target="_blank"
              rel="noreferrer"
            >
              <Github size={15} /> View the project <ArrowRight size={13} />
            </a>
          </div>
          <div className="footer-nav">
            <div>
              <span>EXPLORE</span>
              <Link to="/explore">Open issues</Link>
              <Link to="/analyzer">Issue analyzer</Link>
              <Link to="/saved">Saved issues</Link>
            </div>
            <div>
              <span>CONTRIBUTUGUIDE</span>
              <Link to="/about">About</Link>
              <Link to="/dashboard">Workspace</Link>
              <Link to="/settings">Settings</Link>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} ContribuGuide</span>
            <span>Built for the people who build in the open.</span>
            <span>
              EMAIL SIGN-IN FOR WORKSPACE{" "}
              <span className="footer-spark">✳</span>
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}
