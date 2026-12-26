<div align="center">

<h1>ContribuGuide</h1>

<h3>Find an issue. Understand the work. Make your contribution count.</h3>

<p>Discover public GitHub issues and turn a promising first step into a practical contribution workflow.</p>

<p>
  <a href="#getting-started"><strong>Get started locally</strong></a>
  &nbsp; · &nbsp;
  <a href="#features">Explore features</a>
  &nbsp; · &nbsp;
  <a href="#deploy-to-vercel">Deploy to Vercel</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Shree-Spirit/SWoC">Browse the repository</a>
</p>

<p>
  <img alt="React 18" src="https://img.shields.io/badge/React-18-149eca?logo=react&logoColor=white" />
  <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white" />
  <img alt="GitHub REST API" src="https://img.shields.io/badge/Data-GitHub%20REST%20API-24292f?logo=github&logoColor=white" />
  <img alt="Node.js 20 or newer" src="https://img.shields.io/badge/Node.js-20%2B-43853d?logo=nodedotjs&logoColor=white" />
</p>

<img src="docs/assets/landing-page.png" alt="ContribuGuide landing page showing the path from discovering an issue to contributing" width="100%" />

</div>

ContribuGuide helps contributors move from finding an open-source issue to understanding and planning a focused change. It combines GitHub issue discovery, a repository browser, issue analysis, saved plans, and a four-stage Contribution Journey.

GitHub data is read from the public REST API. Saved work stays in the current browser. Issue analysis uses transparent rules; the app does not call an AI service.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Commands](#commands)
- [Routes and access](#routes-and-access)
- [GitHub integration](#github-integration)
- [Data and privacy](#data-and-privacy)
- [Environment variables](#environment-variables)
- [Deploy to Vercel](#deploy-to-vercel)
- [Verify a deployment](#verify-a-deployment)
- [Troubleshooting](#troubleshooting)
- [Project structure](#project-structure)
- [Limitations](#limitations)

## Features

- Search open GitHub issues by keyword, repository, label, and sort order.
- Search repositories by GitHub username, `owner/repository`, or repository name.
- View issue details, comments, repository files, languages, and README content.
- Keep issue-specific notes, checklist progress, and proposed edits in the browser.
- Work through the Contribution Journey: Discover, Understand, Plan, and Contribute.
- Save issues and contribution plans for later.
- Analyze a public GitHub issue URL or pasted issue text.
- Protect workspace routes with email-code sign-in and short-lived JWT sessions.

## Requirements

- Node.js 20 or newer
- npm
- A modern browser with JavaScript enabled
- For email sign-in: an SMTP account and an Upstash Redis database with REST access

The landing page is public. Dashboard, issue search, the issue workspace, analyzer, saved items, and settings require sign-in. GitHub requests are read-only and use the public API; users do not need to connect a GitHub account.

## Getting started

```bash
git clone https://github.com/Shree-Spirit/SWoC.git
cd SWoC
npm install
```

Create a local environment file from the example:

```powershell
Copy-Item .env.example .env.local
```

Fill in the server values described in [Environment variables](#environment-variables), then start the app:

```bash
npm run dev
```

The development command starts Vite and the local auth API. Open the URL Vite prints, usually `http://localhost:5173`. Vite proxies `/api` requests to the local auth API on port `3001`.

Keep `.env.local` private. It is ignored by Git. Never commit SMTP credentials, Redis tokens, or the JWT signing secret.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite and the local authentication API. |
| `npm run dev:auth` | Start only the local authentication API on port `3001`. |
| `npm run build` | Create the production frontend build in `dist/`. |
| `npm run preview` | Preview the built frontend locally. Serverless auth needs a Vercel preview or production deployment. |

## Routes and access

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Public landing page and Contribution Journey. | Public |
| `/about` | Project information. | Public |
| `/login` | Email-code sign-in. | Public |
| `/dashboard` | Workspace overview and issue history. | Sign-in required |
| `/explore` | Search, filter, sort, and save GitHub issues. | Sign-in required |
| `/issue/:owner/:repo/:issueNumber` | Issue details, repository browser, notes, proposed edits, and checklist. | Sign-in required |
| `/analyzer` | Analyze an issue URL or pasted description. | Sign-in required |
| `/saved` | Saved issues and contribution plans. | Sign-in required |
| `/settings` | Clear locally saved application data. | Sign-in required |

The app uses React Router in the browser. The Vercel rewrite in `vercel.json` serves the app entry point for direct visits and refreshes on client-side routes.

## GitHub integration

The Issue Explorer supports these repository searches:

1. A GitHub username, to find public repositories owned by that user.
2. `owner/repository`, to search a specific public repository.
3. A repository name, to find matching public repositories and choose one.

Keywords, labels, sort order, and pagination are sent to GitHub's Issues Search API. Selecting an issue opens its internal ContribuGuide workspace; a separate link opens the original issue on GitHub.

The issue workspace also fetches public issue, repository, language, README, file, and comment data. Markdown is rendered without injecting raw HTML, and link schemes are restricted. The local proposal editor can help prepare a change, but it does not create branches, commit code, or submit pull requests to GitHub.

## Data and privacy

GitHub requests are unauthenticated and read-only. No GitHub personal access token is included in the browser app.

Saved data is stored in the current browser profile and is not synced to a server or another device.

| Local storage key | Contents |
| --- | --- |
| `contribuguide.analyses.v1` | Saved issues and contribution plans. |
| `contribuguide.explored-issues.v1` | Issue history shown on the dashboard. |
| `contribuguide.journey.v1` | Selected issue and Contribution Journey progress. |
| `contribuguide.issue-workspaces.v1` | Per-issue checklist, notes, browsing location, and proposed edits. |

Use **Settings** to clear locally stored application data.

### How sign-in works

The user enters an email address and receives a six-digit verification code through SMTP. Codes expire after 10 minutes, are stored as HMAC digests in Upstash Redis, and are deleted after successful verification. Redis also tracks email and IP request limits. The app does not collect or store passwords.

Successful verification sets a 30-minute HS256 JWT in an `HttpOnly`, `SameSite=Lax` cookie. The cookie is `Secure` in production. The JWT signing secret stays on the server.

## Environment variables

These values are required by the authentication API. Use the same names in local `.env.local` and in Vercel Project Settings → Environment Variables.

| Variable | Description |
| --- | --- |
| `JWT_SECRET` | Random secret with at least 32 bytes. Keep it server-side. Rotating it invalidates active sessions. |
| `SMTP_HOST` | SMTP server hostname. |
| `SMTP_PORT` | SMTP port, usually `587` for STARTTLS or `465` for implicit TLS. |
| `SMTP_SECURE` | Use `false` for port `587` or `true` for port `465`. |
| `SMTP_USER` | SMTP account username. |
| `SMTP_PASS` | SMTP password or provider app password. |
| `SMTP_FROM` | Verified sender, for example `ContribuGuide <no-reply@example.com>`. |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST endpoint URL. |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token. |

Generate a signing secret with Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Use the result as `JWT_SECRET`. Do not use a `VITE_` prefix for any secret: Vite variables with that prefix can be exposed in browser code. Do not paste real secret values into issues, screenshots, or source control.

## Deploy to Vercel

This repository is configured for Vercel. It contains a Vite frontend, the Node.js function at `api/auth.js`, and an SPA rewrite in `vercel.json`.

### 1. Prepare the external services

- Create an Upstash Redis database and note its REST URL and REST token.
- Set up an SMTP provider and verify the sender address used for `SMTP_FROM`.
- Generate a strong `JWT_SECRET` using the command above.

### 2. Import the repository

1. Push the project to GitHub if it is not already there.
2. In Vercel, choose **Add New → Project**, import `Shree-Spirit/SWoC`, and select the project root containing `package.json` and `vercel.json`.
3. Keep the Vite framework detection. Confirm the build command is `npm run build` and the output directory is `dist`.
4. Add all nine server environment variables from the table above. Select **Production** and **Preview** for each variable if email sign-in should work in both environments. Use separate service credentials where appropriate.
5. Deploy the project.

Vercel creates preview deployments for non-production branches and a production deployment from the configured production branch. A deployment does not receive environment variable changes made after it was created; trigger a new deployment after changing those values.

### 3. Deploy from the CLI (optional)

From the directory containing `package.json` and `vercel.json`:

```bash
npm install --global vercel
vercel login
vercel
```

Link the directory to the intended Vercel project when prompted. Add the production and preview secrets in that project's Environment Variables before testing sign-in. When ready to intentionally publish a production deployment, run:

```bash
vercel --prod
```

### 4. Local and Vercel environment differences

For `npm run dev`, use a private `.env.local` file copied from `.env.example`. For Vercel, enter values in the project settings; do not commit or upload `.env.local`. The development API is `server/dev-api.js`; Vercel deploys `api/auth.js` as a serverless function. Both use the shared auth implementation in `server/auth.js`.

Useful Vercel documentation: [Vite deployments](https://vercel.com/docs/frameworks/frontend/vite), [Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js), and [environment variables](https://vercel.com/docs/environment-variables).

## Verify a deployment

After deployment, check the following on the Vercel URL:

1. Open `/` and confirm the public landing page loads.
2. Open `/login`, request a code for an email you can access, and verify the code.
3. Confirm sign-in opens the dashboard and `/explore` can load GitHub issues.
4. Open and refresh an issue workspace URL to confirm the SPA rewrite works.
5. Sign out and confirm a protected route redirects to sign-in.
6. Try a Preview deployment as well as Production if both environments are configured.

To verify the frontend build locally:

```bash
npm run build
npm run preview
```

The local preview does not provide Vercel's serverless function runtime. Test email sign-in against a Vercel Preview deployment, or run the full local development command with working `.env.local` credentials.

## Troubleshooting

- **Sign-in reports that the service is unavailable:** check that all SMTP, JWT, and Upstash variables are present in the environment for that deployment. Review Vercel Function logs for configuration or provider errors.
- **Preview sign-in works but Production does not:** confirm the variables are enabled for Production as well as Preview, then create a new production deployment.
- **Verification emails do not arrive:** check the SMTP host, port, `SMTP_SECURE`, provider app password, sender verification, and spam folder.
- **Direct route refresh returns 404:** confirm `vercel.json` is included in the deployed project root and that the latest deployment succeeded.
- **GitHub issue loading fails:** check the browser connection and GitHub's unauthenticated API rate limits. Private issues are not available through this integration.
- **Local sign-in fails:** confirm `.env.local` has real values and restart `npm run dev` after changing it.

## Project structure

```text
api/
  auth.js                 Vercel authentication function
server/
  auth.js                 Shared email-code and JWT logic
  dev-api.js              Local authentication API
src/
  components/             Shared UI and Contribution Journey
  layouts/                Authenticated workspace shell
  pages/                  Landing, workspace, and issue pages
  services/               GitHub API and issue analysis
  styles/                 Component-scoped styles
  utils/                  Browser storage helpers
  App.jsx                 Routes and providers
  main.jsx                React entry point
scripts/
  dev.js                  Starts Vite and the local auth API
vercel.json               SPA route rewrite
```

## Limitations

- Unauthenticated GitHub API rate limits apply; private repositories and issues are unavailable.
- GitHub issue search has result limits.
- Large repository files may not be previewable through GitHub's Contents API.
- Issue analysis and plain-language summaries use rule-based logic, not an AI model.
- Notes, checklists, saved items, and proposed edits stay in the current browser and do not change GitHub.
- JWT sessions expire after 30 minutes. Signing out clears the cookie; rotating `JWT_SECRET` invalidates active sessions.
