# ContribuGuide

A responsive React + Vite application that helps contributors understand public GitHub issues and make a practical contribution plan. Analysis is transparent and rule based; no paid service or AI API is used. Saved plans are stored in browser localStorage.

## Run locally

1. Install Node.js 18 or newer.
2. From this directory, install dependencies: `npm install`
3. Start the development server: `npm run dev`
4. Open the local URL printed by Vite (usually http://localhost:5173).

For a production build, run `npm run build`; preview it with `npm run preview`.

## Features
- Fetches public GitHub issue details from GitHub's unauthenticated REST API.
- Accepts manually pasted issue descriptions.
- Produces a plain-language summary, keyword-based skills and difficulty estimate, contribution steps, and an interactive PR checklist.
- Saves, reopens, and deletes plans in localStorage.
- Handles invalid URLs, pull requests, missing/private issues, network failures, and API rate limits.

GitHub's unauthenticated API limits apply. Private issues cannot be fetched.
