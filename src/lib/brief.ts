import {
  categoryLabel,
  categories,
  type AnalysisResult,
  type FollowUpQuestion,
  type ProjectBrief,
  type Requirement,
} from "../types.ts";

function itemsForCategory(analysis: AnalysisResult, category: string): string[] {
  return analysis.requirements
    .filter((requirement) => requirement.category === category)
    .map((requirement) => requirement.item);
}

export function summarizeProject(requirements: Requirement[]): string {
  if (!requirements.length) return "No project details are available yet.";

  const featureScope = requirements.find((requirement) => requirement.category === "features");
  const featureSummary =
    !featureScope || featureScope.status === "missing"
      ? "Feature scope has not been specified."
      : featureScope.status === "unclear"
        ? `Feature scope needs confirmation: ${featureScope.item.replace(/^To be confirmed:\s*/i, "")}.`
        : featureScope.item.trim().toLowerCase() === "not specified"
          ? "Feature scope was marked confirmed, but details are not recorded."
        : `Confirmed feature scope: ${featureScope.item}.`;
  const stillToConfirm = requirements
    .filter((requirement) => requirement.category !== "features" && requirement.status !== "confirmed")
    .map((requirement) =>
      requirement.status === "missing"
        ? categoryLabel(requirement.category)
        : `${categoryLabel(requirement.category)} (${requirement.item.replace(/^To be confirmed:\s*/i, "")})`,
    );

  return `${featureSummary} ${
    stillToConfirm.length
      ? `Still to confirm: ${stillToConfirm.join(", ")}.`
      : "Other project details are confirmed."
  }`;
}

export function createBrief(
  analysis: AnalysisResult,
  questions: FollowUpQuestion[],
): ProjectBrief {
  const linesFor = (status: "confirmed" | "unclear" | "missing") =>
    analysis.requirements
      .filter((requirement) => requirement.status === status)
      .map(
        (requirement) =>
          `• ${categoryLabel(requirement.category)}: ${requirement.item}` +
          (requirement.evidence ? ` — “${requirement.evidence}”` : ""),
      )
      .join("\n") || "None identified.";

  return {
    overview: summarizeProject(analysis.requirements),
    confirmed: linesFor("confirmed"),
    unclear: linesFor("unclear"),
    missing: linesFor("missing"),
    responsibilities:
      itemsForCategory(analysis, "responsibilities").join("\n") || "To be confirmed.",
    questions:
      questions.map((question, index) => `${index + 1}. ${question.text}`).join("\n") ||
      "No open questions.",
    definitionOfDone:
      itemsForCategory(analysis, "definition_of_done").join("\n") || "To be confirmed.",
  };
}

export function syncBriefWithAnalysis(
  currentBrief: ProjectBrief,
  previousAnalysis: AnalysisResult,
  nextAnalysis: AnalysisResult,
  questions: FollowUpQuestion[],
): ProjectBrief {
  const previousDraft = createBrief(previousAnalysis, questions);
  const nextDraft = createBrief(nextAnalysis, questions);

  return {
    overview:
      currentBrief.overview === previousDraft.overview
        ? nextDraft.overview
        : currentBrief.overview,
    confirmed:
      currentBrief.confirmed === previousDraft.confirmed
        ? nextDraft.confirmed
        : currentBrief.confirmed,
    unclear:
      currentBrief.unclear === previousDraft.unclear
        ? nextDraft.unclear
        : currentBrief.unclear,
    missing:
      currentBrief.missing === previousDraft.missing
        ? nextDraft.missing
        : currentBrief.missing,
    responsibilities:
      currentBrief.responsibilities === previousDraft.responsibilities
        ? nextDraft.responsibilities
        : currentBrief.responsibilities,
    questions:
      currentBrief.questions === previousDraft.questions
        ? nextDraft.questions
        : currentBrief.questions,
    definitionOfDone:
      currentBrief.definitionOfDone === previousDraft.definitionOfDone
        ? nextDraft.definitionOfDone
        : currentBrief.definitionOfDone,
  };
}

export function countSettledCategories(analysis: AnalysisResult): number {
  return categories.filter((category) => {
    const requirements = analysis.requirements.filter(
      (requirement) => requirement.category === category.id,
    );
    return requirements.length > 0 && requirements.every((item) => item.status === "confirmed");
  }).length;
}

export function formatBrief(brief: ProjectBrief): string {
  return [
    "PROJECT BRIEF",
    "",
    "PROJECT OVERVIEW",
    brief.overview,
    "",
    "CONFIRMED REQUIREMENTS",
    brief.confirmed,
    "",
    "UNCLEAR REQUIREMENTS",
    brief.unclear,
    "",
    "MISSING INFORMATION",
    brief.missing,
    "",
    "CLIENT RESPONSIBILITIES",
    brief.responsibilities,
    "",
    "QUESTIONS TO ASK",
    brief.questions,
    "",
    "DEFINITION OF DONE",
    brief.definitionOfDone,
  ].join("\n");
}

function cleanClientSection(section: string): string {
  const seen = new Set<string>();
  return section
    .split("\n")
    .map((line) => line.replace(/\s+—\s+“.*”$/, "").trim())
    .filter((line) => {
      if (!line) return false;
      const normalized = line
        .replace(/^(?:•\s*|\d+\.\s*)/, "")
        .replace(/\s+/g, " ")
        .toLowerCase();
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    })
    .map((line, index) =>
      /^\d+\.\s/.test(line) ? `${index + 1}. ${line.replace(/^\d+\.\s*/, "")}` : line,
    )
    .join("\n");
}

export function formatClientBrief(brief: ProjectBrief): string {
  return formatBrief({
    ...brief,
    confirmed: cleanClientSection(brief.confirmed),
    unclear: cleanClientSection(brief.unclear),
    missing: cleanClientSection(brief.missing),
    responsibilities: cleanClientSection(brief.responsibilities),
    questions: cleanClientSection(brief.questions),
    definitionOfDone: cleanClientSection(brief.definitionOfDone),
  });
}
