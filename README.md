<div align="center">

<h1>ContribuGuide</h1>

<h3>Find an issue. Understand the work. Make your contribution count.</h3>

<p>
  Discover public GitHub issues and turn a promising first step into a practical contribution workflow.
</p>

<p>
  <a href="#getting-started"><strong>Get started locally</strong></a>
  &nbsp; · &nbsp;
  <a href="#features">Explore features</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Shree-Spirit/SWoC">Browse the repository</a>
</p>

<p>
  <img alt="React 18" src="https://img.shields.io/badge/React-18-149eca?logo=react&logoColor=white" />
  <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white" />
  <img alt="GitHub REST API" src="https://img.shields.io/badge/Data-GitHub%20REST%20API-24292f?logo=github&logoColor=white" />
  <img alt="Node.js 18 or newer" src="https://img.shields.io/badge/Node.js-18%2B-43853d?logo=nodedotjs&logoColor=white" />
</p>

<img src="docs/assets/landing-page.png" alt="ContribuGuide landing page showing the four-step path from discovering an issue to contributing" width="100%" />

</div>

ContribuGuide is a focused workspace for moving from **“I found an issue”** to **“I know what to do next.”** It brings issue discovery, repository browsing, plain-language understanding, local planning, and contribution preparation into one place.

GitHub supplies public issue and repository data. Your saved work stays in this browser. Analysis is rule based and labeled clearly; no AI service is configured.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Available commands](#available-commands)
- [Application routes](#application-routes)
- [How repository and issue search works](#how-repository-and-issue-search-works)
- [Issue workspace](#issue-workspace)
- [Data and privacy](#data-and-privacy)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Limitations](#limitations)

## Features

- Search open issues across GitHub, with keyword, label, repository, and sort filters.
- Search by GitHub username to find public repositories owned by that account, by `owner/repository`, or by repository name.
- Open an issue in a ContribuGuide workspace with its description, labels, status, author, dates, and comments.
- Browse public repository directories and read source files, languages, and README content inside the app.
- Keep implementation notes and proposed code edits locally, then copy or download a proposal.
- Track issue-specific checklist progress in the browser.
- Continue an issue through the four-stage Contribution Journey: Discover, Understand, Plan, and Contribute.
- Save issues and contribution plans for later.
- Use the Issue Analyzer with a public issue URL or pasted issue text.

## Requirements

- Node.js 18 or newer
- npm
- A modern browser with JavaScript enabled

No environment variables or GitHub credentials are required for the public, read-only API features.

## Getting started

```bash
git clone <repository-url>
cd <repository-directory>
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

To create and preview a production build:

```bash
npm run build
npm run preview
```

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Build the static application into `dist/`. |
| `npm run preview` | Serve the production build locally for review. |

## Application routes

| Route | Purpose |
| --- | --- |
| `/` | Public landing page and Live Contribution Journey. |
| `/dashboard` | Workspace overview, saved item counts, and recent issue history. |
| `/explore` | Search GitHub issues, filter labels, sort, and save issues. |
| `/issue/:owner/:repo/:issueNumber` | Internal issue details, repository browser, notes, proposed edits, and checklist. |
| `/analyzer` | Rule-based analysis of a public issue URL or pasted description. |
| `/saved` | Saved issues and contribution plans. |
| `/about` | Project information. |
| `/settings` | Clear locally saved application data. |

The issue route is addressable directly, so it can be refreshed or shared. A production host must serve the app's `index.html` for application routes such as `/issue/owner/repository/123` (history fallback / SPA rewrite).

## How repository and issue search works

The Issue Explorer accepts three forms in its repository field:

1. **GitHub username** — ContribuGuide fetches that user's public repositories and searches their open issues with the GitHub `user:` qualifier.
2. **`owner/repository`** — ContribuGuide validates that the public repository exists and searches its open issues with `repo:`.
3. **Repository name** — ContribuGuide searches public repositories by name and lets the user select a match before loading issues.

Keyword search, available labels, sorting, and pagination are applied through the GitHub Issues Search API. Selecting an issue opens its internal ContribuGuide workspace. The original GitHub issue remains available through a secondary link.

## Issue workspace

The internal issue workspace fetches issue, repository, language, README, file, and comment data from GitHub's public REST API. The issue description, README, and comments support common Markdown elements. Raw HTML is not injected into the page, and link and image URL schemes are restricted before rendering.

The repository browser displays data returned by GitHub. Source files can be previewed, copied, and used as the starting point for a local proposed edit. The proposal editor does not write to GitHub. Remote branches, commits, and pull requests require a separate authenticated Git or GitHub workflow; this application does not perform those write operations.

The workspace's checklist, notes, and proposed edits are stored per issue in browser `localStorage`. The existing Contribution Journey supplies the step-by-step contribution plan rather than creating a second planner.

## Data and privacy

ContribuGuide makes unauthenticated, read-only requests to `https://api.github.com`. It does not include a GitHub personal access token in the client.

Application data is kept in the current browser profile. It is not synced to a server or another device. Current storage keys are:

| Key | Data |
| --- | --- |
| `contribuguide.analyses.v1` | Saved issues and contribution plans. |
| `contribuguide.explored-issues.v1` | Issue history used by the dashboard. |
| `contribuguide.journey.v1` | Selected issue and Contribution Journey progress. |
| `contribuguide.issue-workspaces.v1` | Per-issue checklist, notes, repository browsing location, and proposed edits. |

Use **Settings** to clear locally stored application data.

## Project structure

```text
src/
├── components/       Shared UI, Markdown rendering, and journey stages
├── layouts/          Workspace navigation and page shell
├── pages/            Route-level pages, including the issue workspace
├── services/         GitHub API and issue analysis logic
├── styles/           Component-scoped styles
├── utils/            Browser storage helpers
├── App.jsx           Application routes
└── main.jsx          React entry point
```

## Deployment

Run `npm run build` and deploy the contents of `dist/` to a static web host. Configure the host to rewrite unknown paths to `index.html`; otherwise direct navigation or refreshes on client-side routes will return a host-level 404. No backend or secret configuration is required for the current public read-only workflow.

## Limitations

- GitHub unauthenticated rate limits apply. The app displays API and network errors when requests cannot be completed.
- Private repositories and issues are not available through this public workflow.
- GitHub's issue search has result limits; the explorer reports its paging behavior in the interface.
- Large repository files may not be previewable through GitHub's Contents API.
- The Issue Analyzer and issue explanation use transparent rule-based logic, not an AI model.
- Proposed edits and checklists stay in local browser storage and do not modify a GitHub repository.
