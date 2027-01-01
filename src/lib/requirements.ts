import type {
  AnalysisResult,
  RequirementStatus,
} from "../types.ts";
import { summarizeProject } from "./brief.ts";

export function changeRequirementStatus(
  analysis: AnalysisResult,
  id: string,
  status: RequirementStatus,
): AnalysisResult {
  const requirements = analysis.requirements.map((requirement) =>
    requirement.id === id
      ? {
          ...requirement,
          status,
          explanation:
            status === "confirmed"
              ? requirement.evidence
                ? "Marked confirmed by you. Review the quoted source before sharing."
                : "Confirmed by you after client follow-up; no source quote was included in the original request."
              : status === "unclear"
                ? "Marked unclear by you. Follow up with the client."
                : "Marked missing by you. Ask the client for this information.",
        }
      : requirement,
  );

  return {
    ...analysis,
    summary: summarizeProject(requirements),
    requirements,
  };
}
