# BriefReady

**Ask first. Build second.**

BriefReady turns a client's short, ambiguous message into an editable project brief and a prioritized list of follow-up questions. It labels eight scope decisions as confirmed, unclear, or missing; every confirmed item links to the exact words that support it.

## Run locally

Requires Python 3.10+; no packages, API keys, database, or external services are needed.

```bash
python3 server.py
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Stop the server with Ctrl+C. Choose a different port with `python3 server.py --port 8001`.

## Deploy to Vercel

1. Import this GitHub repository into Vercel.
2. Keep the **Other** framework preset, with no build or install command. The included `vercel.json` serves `public/` and lets Vercel map `api/analyze.py` to `/api/analyze`.
3. Deploy. No environment variables or third-party API keys are needed.

## Try it

Load the included example or paste a request of up to 10,000 characters, then select **Build my brief**. Edit the draft fields, click a supporting quote to select it in the original, and copy the brief and open questions. Try a precise deadline and budget as well as vague words such as "modern" and "quickly."

The prototype uses conservative, deterministic rules instead of an LLM. It does not save, upload, or transmit pasted text. **Confirmed** means the text matched a rule and its quoted evidence appears verbatim in the request—not that an AI or a person verified the client's intent. Review the draft before sending it.

## Tests

```bash
python3 -m unittest discover -s tests -v
```

## Stack

- Python standard-library HTTP server and JSON analysis API
- Responsive HTML, CSS, and browser JavaScript (no build step)
- Fixed checklist: pages, features, content, design, deadline, budget, responsibilities, and definition of done
