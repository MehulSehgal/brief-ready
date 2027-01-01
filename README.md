# BriefReady

**Ask first. Build second.**

BriefReady turns a client's message into a draft project brief and prioritized follow-up questions. It checks eight scope categories—pages, features, content, design, deadline, budget, responsibilities, and definition of done—and keeps the original request available for review.

## Run locally

Requires Node.js 22.18 or newer.

```bash
npm install
npm run dev:vercel -- --local
```

The Vercel development server prints the local URL. No API key or external AI service is needed.

## Deploy to Vercel

1. Import the `brief-ready` GitHub repository into Vercel.
2. Set **Root Directory** to `.` and **Framework Preset** to **Vite**. Vercel detects `npm run build` and output directory `dist`; leave the install command at its default.
3. Deploy. No environment variables or API keys are required.

## How it works

Analysis runs with deterministic rules in the serverless API. It checks for explicit page names, common features and content types, vague design/timing terms, dates, budgets, responsibilities, and completion criteria. Supporting quotes are taken directly from the original message. No Gemini, Tavily, or other external AI/search service is called, and the app has no database.

Rule-based analysis is private and predictable, but less flexible than an LLM: unusual wording may not be recognized. Review the draft and confirm scope with the client before sharing it.

The dashboard lets you filter and edit requirements, review source evidence, manage follow-up questions, edit the project brief, copy it, download it as text, or print/save it as a PDF.

## Tests and production build

```bash
npm test
npm run build
```
