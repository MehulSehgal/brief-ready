import { categoryLabel, type AnalysisResult } from "../types.ts";

export type ReadinessStatus = "Ready" | "Needs answers" | "High risk";

export interface ProjectReadiness {
  status: ReadinessStatus;
  reasons: string[];
}

export function getProjectReadiness(analysis: AnalysisResult): ProjectReadiness {
  const unresolved = analysis.requirements.filter(
    (requirement) => requirement.status !== "confirmed" || requirement.conflict,
  );
  const hasConflict = unresolved.some((requirement) => requirement.conflict);

  return {
    status: hasConflict ? "High risk" : unresolved.length ? "Needs answers" : "Ready",
    reasons: unresolved.map((requirement) =>
      requirement.conflict
        ? `${categoryLabel(requirement.category)}: conflicting client messages — ${requirement.item}`
        : `${categoryLabel(requirement.category)}: ${
            requirement.status === "missing" ? "not specified" : requirement.item
          }`,
    ),
  };
}
