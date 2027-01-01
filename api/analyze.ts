import type { VercelRequest, VercelResponse } from "@vercel/node";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";
import { MAX_REQUEST_LENGTH } from "../src/types.ts";

function getRequestText(body: unknown): string | null {
  let payload = body;
  if (typeof body === "string") {
    try {
      payload = JSON.parse(body);
    } catch {
      return null;
    }
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("requestText" in payload) ||
    typeof payload.requestText !== "string"
  ) {
    return null;
  }
  return payload.requestText;
}

export default function handler(request: VercelRequest, response: VercelResponse): void {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Use POST to analyze a request." });
    return;
  }

  const requestText = getRequestText(request.body);
  if (requestText === null || !requestText.trim()) {
    response.status(400).json({ error: "Paste a client request to get started." });
    return;
  }
  if (requestText.length > MAX_REQUEST_LENGTH) {
    response.status(413).json({
      error: `Keep the request under ${MAX_REQUEST_LENGTH.toLocaleString()} characters.`,
    });
    return;
  }

  response.status(200).json(analyzeRequest(requestText));
}
