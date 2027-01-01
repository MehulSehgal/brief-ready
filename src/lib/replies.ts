import { summarizeProject } from "./brief.ts";
import { validateConfirmedEvidence } from "./requirements.ts";
import type { AnalysisChange, AnalysisResult, Requirement } from "../types.ts";

function evidenceFromReply(
  requirement: Requirement,
  sourceText: string,
  replyStart: number,
): Pick<Requirement, "evidence" | "evidenceStart" | "evidenceEnd"> {
  if (requirement.evidenceStart === null || requirement.evidenceEnd === null) {
    return { evidence: "", evidenceStart: null, evidenceEnd: null };
  }

  const evidenceStart = replyStart + requirement.evidenceStart;
  const evidenceEnd = replyStart + requirement.evidenceEnd;
  if (sourceText.slice(evidenceStart, evidenceEnd) !== requirement.evidence) {
    return { evidence: "", evidenceStart: null, evidenceEnd: null };
  }
  return { evidence: requirement.evidence, evidenceStart, evidenceEnd };
}

function findExactItem(sourceText: string, item: string): { text: string; start: number } | null {
  const trimmedItem = item.trim();
  if (!trimmedItem) return null;
  const start = sourceText.toLowerCase().indexOf(trimmedItem.toLowerCase());
  return start < 0 ? null : { text: sourceText.slice(start, start + trimmedItem.length), start };
}

function statusText(requirement: Requirement): string {
  return `${requirement.item} (${requirement.status})`;
}

export function mergeReplyAnalysis(
  previous: AnalysisResult,
  completeAnalysis: AnalysisResult,
  replyAnalysis: AnalysisResult,
  sourceText: string,
  replyStart: number,
): { analysis: AnalysisResult; changes: AnalysisChange[] } {
  const requirements = completeAnalysis.requirements.map((current) => {
    const earlier = previous.requirements.find((item) => item.category === current.category);
    const reply = replyAnalysis.requirements.find((item) => item.category === current.category);
    if (!earlier || !reply) return current;

    if (earlier.editedByUser) {
      const exactItem = findExactItem(sourceText, earlier.item);
      const replyDiffers =
        reply.status === "confirmed" &&
        reply.item.toLowerCase() !== earlier.item.trim().toLowerCase();
      const conflict = Boolean(current.conflict || replyDiffers || earlier.conflict);
      const evidence = exactItem && !conflict
        ? {
            evidence: exactItem.text,
            evidenceStart: exactItem.start,
            evidenceEnd: exactItem.start + exactItem.text.length,
          }
        : evidenceFromReply(reply, sourceText, replyStart);

      return {
        ...current,
        ...evidence,
        item: earlier.item,
        status: !conflict && exactItem ? "confirmed" as const : "unclear" as const,
        conflict,
        editedByUser: true,
        explanation: conflict
          ? "Edited by you. Client messages disagree about this detail; compare both messages before deciding."
          : exactItem
            ? "Edited by you. This exact detail appears in the client messages."
            : "Edited by you. This detail needs an exact matching quote in the client messages before it can be confirmed.",
      };
    }

    if (earlier.conflict) {
      return {
        ...current,
        ...earlier,
        status: "unclear" as const,
        conflict: true,
        explanation: "Earlier client messages conflict; ask the client which instruction is current.",
      };
    }

    if (
      earlier.status === "confirmed" &&
      reply.status !== "missing" &&
      reply.item.toLowerCase() !== earlier.item.toLowerCase()
    ) {
      const replyEvidence = evidenceFromReply(reply, sourceText, replyStart);
      const isConflict = reply.status === "confirmed";
      return {
        ...current,
        ...replyEvidence,
        item: isConflict
          ? `Earlier: ${earlier.item}; reply: ${reply.item}`
          : `Earlier: ${earlier.item}; reply needs clarification: ${reply.item}`,
        status: "unclear" as const,
        conflict: isConflict || current.conflict,
        explanation: isConflict
          ? "The reply gives a different confirmed detail. Compare both client messages before changing the scope."
          : "The reply adds an unclear detail. Keep the earlier answer in view and clarify how they fit together.",
      };
    }

    return current;
  });

  const validated = validateConfirmedEvidence(
    { ...completeAnalysis, requirements, summary: summarizeProject(requirements) },
    sourceText,
  );
  const changes = previous.requirements.flatMap((earlier) => {
    const current = validated.requirements.find((item) => item.category === earlier.category);
    if (
      !current ||
      (current.item === earlier.item &&
        current.status === earlier.status &&
        current.conflict === earlier.conflict)
    ) {
      return [];
    }
    return [{
      category: earlier.category,
      before: statusText(earlier),
      after: statusText(current),
    }];
  });

  return { analysis: validated, changes };
}
