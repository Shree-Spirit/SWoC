# ContribuGuide

A React + Vite application for discovering public GitHub issues and making a practical contribution plan. GitHub issue data is fetched from the public REST API. Analysis is transparent and rule based; saved items and explored issue history stay in browser `localStorage`.

The homepage includes a four-stage contribution journey: discover an issue, understand it, work through a plan, and prepare a contribution. Journey progress is saved locally and can be resumed from the dashboard or Saved Issues.

## Run locally

1. Install Node.js 18 or newer.
2. From this directory, run `npm install`.
3. Start the development server with `npm run dev`.
4. Open the local URL printed by Vite (usually `http://localhost:5173`).

For a production build, run `npm run build`; preview it with `npm run preview`.

## Pages

- `/` — public landing page
- `/dashboard` — actual issue exploration and saved item counts, quick actions, and recent issues
- `/explore` — GitHub issue search, label and repository filters, sorting, paging, and saving
- `/analyzer` — analyze a GitHub issue URL or pasted description
- `/saved` — saved issues and contribution plans
- `/about` — project purpose and technology
- `/settings` — clear locally saved data

React Router handles client-side navigation. Vite serves the app entry point for nested routes during development, so refreshing a page such as `/explore` works locally.

## Storage

- `contribuguide.analyses.v1` stores saved issues and contribution plans.
- `contribuguide.explored-issues.v1` stores unique public issues returned by the explorer for dashboard history and counts.
- `contribuguide.journey.v1` stores the selected issue, analysis, current stage, and checklist progress.

GitHub's unauthenticated API limits apply. Private issues cannot be fetched.
