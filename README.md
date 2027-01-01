# BriefReady

**Ask first. Build second.**

BriefReady turns a client's message into an evidence-backed project brief and a prioritized list of follow-up questions. It checks eight scope categories—pages, features, content, design, deadline, budget, responsibilities, and definition of done—and keeps the original request available for review.

## Run locally

Requires Node.js 22.18 or newer.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` to a key from Google AI Studio. The key is used only by the server-side API; never add it to frontend code or commit it.
3. Start the full app and API:

   ```bash
   npm run dev:vercel -- --local
   ```

The Vercel development server prints the local URL. Without an API key, the app still loads and the analysis endpoint returns an explicit configuration error.

## Deploy to Vercel

1. Import the `brief-ready` GitHub repository into Vercel.
2. Set the **Root Directory** to `.` and **Framework Preset** to **Vite**. Vercel detects the build command (`npm run build`) and output directory (`dist`); leave the install command at its default.
3. Add `GEMINI_API_KEY` as an environment variable for the deployment environments you use. Optionally set `GEMINI_MODEL`; the default is the lower-cost `gemini-3.5-flash-lite` model.
4. Deploy.

The API key must be configured in Vercel's server-side environment variables. Do not use a `VITE_` prefix, which would expose it to the browser.

## How it works

Each analysis makes one request to Google Gemini. The server validates the response and checks every supporting quote against the original text; unsupported confirmed claims are downgraded to unclear, and absent checklist categories are added as missing. The dashboard lets you filter and edit requirements, review source evidence, manage questions, update the project brief, copy it, or print/save it as a PDF.

BriefReady does not use accounts or a database and does not save pasted requests. Request text is sent to Google Gemini for analysis, so remove confidential details before using the app. AI output is a draft, not a client-approved scope; review it before sharing.

## Tests and production build

```bash
npm test
npm run build
```
