import {
  categories,
  type AnalysisResult,
  type Category,
  type FollowUpQuestion,
  type QuestionPriority,
  type Requirement,
  type RequirementStatus,
} from "../../types.ts";

const categoryIds = new Set<string>(categories.map((item) => item.id));
const statusIds = new Set<string>(["confirmed", "unclear", "missing"]);
const priorityIds = new Set<string>(["high", "medium", "low"]);
const questionOrder: Category[] = [
  "pages",
  "features",
  "deadline",
  "content",
  "responsibilities",
  "budget",
  "design",
  "definition_of_done",
];

export class AnalysisValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AnalysisValidationError";
  }
}

interface EvidenceMatch {
  quote: string;
  start: number;
  end: number;
}

export function findEvidence(requestText: string, quote: string): EvidenceMatch | null {
  const normalizedQuote = quote.trim();
  if (!normalizedQuote) return null;

  const exactStart = requestText.indexOf(normalizedQuote);
  if (exactStart >= 0) {
    return {
      quote: requestText.slice(exactStart, exactStart + normalizedQuote.length),
      start: exactStart,
      end: exactStart + normalizedQuote.length,
    };
  }

  const sourceWords = [...requestText.matchAll(/\S+/g)];
  const quoteWords = normalizedQuote.match(/\S+/g);
  if (!quoteWords?.length) return null;

  for (let startIndex = 0; startIndex <= sourceWords.length - quoteWords.length; startIndex += 1) {
    const matches = quoteWords.every(
      (word, wordIndex) => sourceWords[startIndex + wordIndex][0] === word,
    );
    if (!matches) continue;

    const first = sourceWords[startIndex];
    const last = sourceWords[startIndex + quoteWords.length - 1];
    const start = first.index;
    const end = last.index + last[0].length;
    return { quote: requestText.slice(start, end), start, end };
  }

  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, expected: string[]): boolean {
  const actual = Object.keys(value);
  return actual.length === expected.length && expected.every((key) => key in value);
}

function requireText(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new AnalysisValidationError(`The AI response has an invalid ${field}.`);
  }
  return value.trim();
}

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && categoryIds.has(value);
}

function isStatus(value: unknown): value is RequirementStatus {
  return typeof value === "string" && statusIds.has(value);
}

function isPriority(value: unknown): value is QuestionPriority {
  return typeof value === "string" && priorityIds.has(value);
}

function validateRequirement(
  value: unknown,
  requestText: string,
  index: number,
): Requirement {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ["category", "item", "status", "evidence", "explanation"]) ||
    !isCategory(value.category) ||
    !isStatus(value.status) ||
    typeof value.evidence !== "string"
  ) {
    throw new AnalysisValidationError(`The AI response has an invalid requirement at position ${index + 1}.`);
  }

  const item = requireText(value.item, "requirement", 240);
  let status = value.status;
  let evidence = "";
  let evidenceStart: number | null = null;
  let evidenceEnd: number | null = null;
  let explanation = requireText(value.explanation, "explanation", 320);

  if (status !== "missing" && value.evidence.trim()) {
    const match = findEvidence(requestText, value.evidence);
    if (match) {
      evidence = match.quote;
      evidenceStart = match.start;
      evidenceEnd = match.end;
    } else if (status === "confirmed") {
      status = "unclear";
      explanation = "The supporting quote could not be verified in the original request. Please review it.";
    }
  } else if (status === "confirmed") {
    status = "unclear";
    explanation = "No supporting quote was provided, so this detail needs review.";
  }

  return {
    id: `requirement-${index + 1}`,
    category: value.category,
    item,
    status,
    evidence,
    evidenceStart,
    evidenceEnd,
    explanation,
  };
}

function validateQuestion(value: unknown, index: number): FollowUpQuestion {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ["text", "priority", "relatedCategory"]) ||
    !isCategory(value.relatedCategory) ||
    !isPriority(value.priority)
  ) {
    throw new AnalysisValidationError(`The AI response has an invalid question at position ${index + 1}.`);
  }

  return {
    id: `question-${index + 1}`,
    text: requireText(value.text, "question", 240),
    priority: value.priority,
    relatedCategory: value.relatedCategory,
  };
}

function fallbackQuestion(category: Category): FollowUpQuestion {
  const categoryInfo = categories.find((item) => item.id === category);
  const priority: QuestionPriority =
    category === "pages" || category === "features" || category === "deadline"
      ? "high"
      : category === "design" || category === "definition_of_done"
        ? "low"
        : "medium";

  return {
    id: `follow-up-${category}`,
    text: categoryInfo?.question ?? "Could you clarify this requirement?",
    priority,
    relatedCategory: category,
  };
}

export function validateAnalysis(value: unknown, requestText: string): AnalysisResult {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ["summary", "requirements", "questions"]) ||
    !Array.isArray(value.requirements) ||
    !Array.isArray(value.questions) ||
    value.requirements.length > 40 ||
    value.questions.length > 20
  ) {
    throw new AnalysisValidationError("The AI response did not match the expected brief format.");
  }

  const summary = requireText(value.summary, "summary", 500);
  const requirements = value.requirements.map((item, index) =>
    validateRequirement(item, requestText, index),
  );

  for (const { id, label } of categories) {
    if (!requirements.some((requirement) => requirement.category === id)) {
      requirements.push({
        id: `missing-${id}`,
        category: id,
        item: "Not specified",
        status: "missing",
        evidence: "",
        evidenceStart: null,
        evidenceEnd: null,
        explanation: `${label} were not specified in the original request.`,
      });
    }
  }

  const questions = value.questions.map(validateQuestion);
  const seenQuestions = new Set(questions.map((question) => question.text.toLowerCase()));
  for (const category of categories) {
    const needsClarification = requirements.some(
      (requirement) =>
        requirement.category === category.id && requirement.status !== "confirmed",
    );
    const hasQuestion = questions.some((question) => question.relatedCategory === category.id);
    if (needsClarification && !hasQuestion) {
      const fallback = fallbackQuestion(category.id);
      if (!seenQuestions.has(fallback.text.toLowerCase())) {
        questions.push(fallback);
        seenQuestions.add(fallback.text.toLowerCase());
      }
    }
  }

  const uniqueQuestions = questions.filter((question, index, all) => {
    const normalized = question.text.trim().toLowerCase();
    return all.findIndex((item) => item.text.trim().toLowerCase() === normalized) === index;
  });
  uniqueQuestions.sort((left, right) => {
    const priorityRank = { high: 0, medium: 1, low: 2 };
    const priorityDifference = priorityRank[left.priority] - priorityRank[right.priority];
    return priorityDifference !== 0
      ? priorityDifference
      : questionOrder.indexOf(left.relatedCategory) -
          questionOrder.indexOf(right.relatedCategory);
  });

  return { summary, requirements, questions: uniqueQuestions };
}
