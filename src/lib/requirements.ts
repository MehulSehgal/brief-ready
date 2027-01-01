import type {
  AnalysisResult,
  RequirementStatus,
} from "../types.ts";
import { summarizeProject } from "./brief.ts";

export function hasExactEvidence(
  requirement: AnalysisResult["requirements"][number],
  sourceText: string,
): boolean {
  return Boolean(
    requirement.evidence &&
      requirement.evidenceStart !== null &&
      requirement.evidenceEnd !== null &&
      requirement.evidenceStart >= 0 &&
      requirement.evidenceEnd > requirement.evidenceStart &&
      requirement.evidenceEnd <= sourceText.length &&
      sourceText.slice(requirement.evidenceStart, requirement.evidenceEnd) === requirement.evidence,
  );
}

function exactItemEvidence(
  sourceText: string,
  item: string,
): Pick<AnalysisResult["requirements"][number], "evidence" | "evidenceStart" | "evidenceEnd"> | null {
  const trimmedItem = item.trim();
  if (!trimmedItem) return null;
  const start = sourceText.toLowerCase().indexOf(trimmedItem.toLowerCase());
  if (start < 0) return null;
  const evidence = sourceText.slice(start, start + trimmedItem.length);
  return { evidence, evidenceStart: start, evidenceEnd: start + evidence.length };
}

export function validateConfirmedEvidence(
  analysis: AnalysisResult,
  sourceText: string,
): AnalysisResult {
  const requirements = analysis.requirements.map((requirement) => {
    if (
      requirement.status !== "confirmed" ||
      (hasExactEvidence(requirement, sourceText) &&
        !requirement.conflict &&
        (!requirement.editedByUser ||
          (requirement.item.trim() &&
            requirement.evidence.toLowerCase().includes(requirement.item.trim().toLowerCase()))))
    ) {
      return requirement;
    }

    return {
      ...requirement,
      status: "unclear" as const,
      explanation: requirement.editedByUser
        ? "Edited by you. This detail needs an exact matching quote in the client messages before it can be confirmed."
        : requirement.conflict
          ? "Client messages conflict; confirm which instruction is current."
          : "No exact source quote supports this item yet, so it remains unclear.",
    };
  });

  return {
    ...analysis,
    summary: summarizeProject(requirements),
    requirements,
  };
}

export function changeRequirementStatus(
  analysis: AnalysisResult,
  id: string,
  status: RequirementStatus,
  sourceText: string,
): AnalysisResult {
  const requirements = analysis.requirements.map((requirement) => {
    if (requirement.id !== id) return requirement;

    const editedEvidence = requirement.editedByUser
      ? exactItemEvidence(sourceText, requirement.item)
      : null;
    const evidence = editedEvidence ?? {
      evidence: requirement.evidence,
      evidenceStart: requirement.evidenceStart,
      evidenceEnd: requirement.evidenceEnd,
    };
    const canConfirm =
      status !== "confirmed" ||
      (!requirement.conflict &&
        (requirement.editedByUser
          ? Boolean(editedEvidence)
          : hasExactEvidence(requirement, sourceText)));
    const nextStatus = canConfirm ? status : "unclear";

    return {
      ...requirement,
      ...(status === "confirmed" && editedEvidence && canConfirm ? evidence : {}),
      status: nextStatus,
      explanation:
        status === "confirmed"
          ? canConfirm
            ? requirement.editedByUser
              ? "Edited by you. Confirmed against an exact quote in the client messages."
              : "Confirmed by you after checking the exact source quote."
            : requirement.editedByUser
              ? "Edited by you. This detail needs an exact matching quote in the client messages before it can be confirmed."
              : requirement.conflict
                ? "Client messages conflict; confirm which instruction is current."
                : "No exact source quote supports this item yet, so it remains unclear."
          : requirement.editedByUser
            ? `Edited by you. ${
                status === "unclear"
                  ? "Follow up with the client."
                  : "Ask the client for this information."
              }`
            : status === "unclear"
              ? "Marked unclear by you. Follow up with the client."
              : "Marked missing by you. Ask the client for this information.",
    };
  });

  return {
    ...analysis,
    summary: summarizeProject(requirements),
    requirements,
  };
}
