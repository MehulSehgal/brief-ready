import type { AnalysisResult } from "../types.ts";

interface ApiError {
  error?: string;
}

export async function analyzeClientRequest(requestText: string): Promise<AnalysisResult> {
  let response: Response;
  try {
    response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText }),
    });
  } catch {
    throw new Error("BriefReady couldn't reach the analysis service. Check your connection and try again.");
  }

  let payload: AnalysisResult | ApiError;
  try {
    payload = (await response.json()) as AnalysisResult | ApiError;
  } catch {
    throw new Error("The analysis service returned an unreadable response. Please try again.");
  }

  if (!response.ok) {
    throw new Error(
      "error" in payload && payload.error
        ? payload.error
        : "The request could not be analyzed. Please try again.",
    );
  }
  return payload as AnalysisResult;
}
