import type {
  AnalysisChange,
  AnalysisResult,
  Category,
  FollowUpQuestion,
  ProjectBrief,
  Requirement,
} from "../types.ts";
import { categories } from "../types.ts";

export const SAVED_BRIEFS_KEY = "briefready.savedBriefs";

export interface SavedBrief {
  id: string;
  savedAt: string;
  messages: string[];
  analysis: AnalysisResult;
  questions: FollowUpQuestion[];
  brief: ProjectBrief;
  changes: AnalysisChange[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCategory(value: unknown): value is Category {
  return categories.some((category) => category.id === value);
}

function isRequirement(value: unknown): value is Requirement {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    isCategory(value.category) &&
    typeof value.item === "string" &&
    (value.status === "confirmed" || value.status === "unclear" || value.status === "missing") &&
    typeof value.evidence === "string" &&
    (typeof value.evidenceStart === "number" || value.evidenceStart === null) &&
    (typeof value.evidenceEnd === "number" || value.evidenceEnd === null) &&
    typeof value.explanation === "string" &&
    (value.conflict === undefined || typeof value.conflict === "boolean") &&
    (value.editedByUser === undefined || typeof value.editedByUser === "boolean")
  );
}

function isQuestion(value: unknown): value is FollowUpQuestion {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.text === "string" &&
    (value.priority === "high" || value.priority === "medium" || value.priority === "low") &&
    isCategory(value.relatedCategory) &&
    (value.editedByUser === undefined || typeof value.editedByUser === "boolean")
  );
}

function isProjectBrief(value: unknown): value is ProjectBrief {
  if (!isRecord(value)) return false;
  return [
    "overview",
    "confirmed",
    "unclear",
    "missing",
    "responsibilities",
    "questions",
    "definitionOfDone",
  ].every((key) => typeof value[key] === "string");
}

function isChange(value: unknown): value is AnalysisChange {
  return (
    isRecord(value) &&
    isCategory(value.category) &&
    typeof value.before === "string" &&
    typeof value.after === "string"
  );
}

function isSavedBrief(value: unknown): value is SavedBrief {
  if (!isRecord(value) || !isRecord(value.analysis) || !isRecord(value.brief)) return false;
  const brief = value.brief;
  return (
    typeof value.id === "string" &&
    typeof value.savedAt === "string" &&
    Array.isArray(value.messages) &&
    value.messages.length > 0 &&
    value.messages.every((message) => typeof message === "string") &&
    typeof value.analysis.summary === "string" &&
    Array.isArray(value.analysis.requirements) &&
    value.analysis.requirements.every(isRequirement) &&
    Array.isArray(value.analysis.questions) &&
    value.analysis.questions.every(isQuestion) &&
    Array.isArray(value.questions) &&
    value.questions.every(isQuestion) &&
    Array.isArray(value.changes) &&
    value.changes.every(isChange) &&
    isProjectBrief(brief)
  );
}

export function listSavedBriefs(storage: Pick<Storage, "getItem">): SavedBrief[] {
  const stored = storage.getItem(SAVED_BRIEFS_KEY);
  if (stored === null) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    throw new Error("Saved briefs in this browser could not be read.");
  }
  if (!Array.isArray(parsed) || !parsed.every(isSavedBrief)) {
    throw new Error("Saved briefs in this browser have an invalid format.");
  }
  return parsed;
}

export function saveBriefToHistory(
  storage: Pick<Storage, "getItem" | "setItem">,
  brief: SavedBrief,
): SavedBrief[] {
  const savedBriefs = [...listSavedBriefs(storage), brief];
  storage.setItem(SAVED_BRIEFS_KEY, JSON.stringify(savedBriefs));
  return savedBriefs;
}

export function deleteBriefFromHistory(
  storage: Pick<Storage, "getItem" | "setItem">,
  id: string,
): SavedBrief[] {
  const savedBriefs = listSavedBriefs(storage).filter((brief) => brief.id !== id);
  storage.setItem(SAVED_BRIEFS_KEY, JSON.stringify(savedBriefs));
  return savedBriefs;
}
