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
  <img alt="Node.js 20 or newer" src="https://img.shields.io/badge/Node.js-20%2B-43853d?logo=nodedotjs&logoColor=white" />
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
- Keep the landing page public and protect workspace routes with email-code sign-in and short-lived JWTs.

## Requirements

- Node.js 20 or newer
- npm
- A modern browser with JavaScript enabled
- SMTP credentials and an Upstash Redis database for email sign-in

The public landing page and GitHub read-only features do not require a sign-in. The workspace auth API requires the server environment variables listed below.

## Getting started

```bash
git clone <repository-url>
cd <repository-directory>
npm install
npm run dev
```

`npm run dev` starts both Vite and the local auth API. For email sign-in, copy `.env.example` to `.env.local` and fill in the server values before starting the app:

```powershell
Copy-Item .env.example .env.local
```

Open the local URL printed by Vite, usually `http://localhost:5173`. The API proxy sends `/api/auth/*` to the auth server on port `3001`. Keep `.env.local` private.

To create and preview a production build:

```bash
npm run build
npm run preview
```

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite and the local auth API together. |
| `npm run dev:auth` | Start only the local email and JWT auth API on port `3001`. |
| `npm run build` | Build the static application into `dist/`. |
| `npm run preview` | Serve the production build locally for review. Vercel functions still need a Vercel preview deployment. |

## Application routes

| Route | Purpose |
| --- | --- |
| `/` | Public landing page and Live Contribution Journey. |
| `/login` | Email verification screen, shown when opening a protected workspace route. |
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

### Email sign-in and JWTs

The landing page stays public. Workspace routes redirect to `/login` when there is no valid session. The user enters an email address, receives a six-digit code over SMTP, and submits it to the auth API. A successful verification issues a 30-minute HS256 JWT in an `HttpOnly`, `SameSite=Lax` cookie with `Secure` enabled in production. The signing key never goes to the browser. The API checks the JWT before the client opens workspace routes.

One-time codes expire after 10 minutes, are stored as HMAC digests in Upstash Redis, and are deleted after successful verification. Redis also tracks email and IP request limits. No password is collected or stored. An email address that can receive the code can create a sign-in identity.

Generate a random signing secret, for example with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Configure these server environment variables in Vercel (and in `.env.local` for local development):

| Variable | Purpose |
| --- | --- |
| `JWT_SECRET` | Random signing secret, at least 32 bytes. Keep it server-side and rotate it only when you intend to expire all sessions. |
| `SMTP_HOST` | SMTP server hostname. |
| `SMTP_PORT` | SMTP port, commonly `587` for STARTTLS or `465` for implicit TLS. |
| `SMTP_SECURE` | `true` for port `465`; `false` for STARTTLS on port `587`. |
| `SMTP_USER` | SMTP account username. |
| `SMTP_PASS` | SMTP password or provider app password. |
| `SMTP_FROM` | Verified sender address, for example `ContribuGuide <no-reply@example.com>`. |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST endpoint. |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token. |

Use a provider app password where applicable. Do not put SMTP credentials, Redis tokens, or the JWT secret in a `VITE_` variable, source file, or committed `.env` file.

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

The project is configured for Vercel: Vercel builds the Vite frontend and deploys the `api/auth.js` Node function. `vercel.json` provides the SPA rewrite for direct route visits. Add the SMTP, JWT, and Upstash variables above in the Vercel project's Environment Variables for Preview and Production, then deploy the updated branch. The current live deployment does not change until a new deployment is created.

For local development, create `.env.local` from `.env.example` and provide working SMTP, JWT, and Upstash values before running `npm run dev`. Email delivery and verification cannot work until those credentials are configured.

## Limitations

- GitHub unauthenticated rate limits apply. The app displays API and network errors when requests cannot be completed.
- Private repositories and issues are not available through this public workflow.
- GitHub's issue search has result limits; the explorer reports its paging behavior in the interface.
- Large repository files may not be previewable through GitHub's Contents API.
- The Issue Analyzer and issue explanation use transparent rule-based logic, not an AI model.
- Proposed edits and checklists stay in local browser storage and do not modify a GitHub repository.
- JWT sessions expire after 30 minutes. Signing out clears the browser cookie; rotating `JWT_SECRET` invalidates all issued tokens.
