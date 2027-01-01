import type { FollowUpQuestion, QuestionPriority } from "../types.ts";

const priorityRank: Record<QuestionPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function sortQuestionsByPriority(
  questions: FollowUpQuestion[],
): FollowUpQuestion[] {
  return questions
    .map((question, index) => ({ question, index }))
    .sort(
      (left, right) =>
        priorityRank[left.question.priority] - priorityRank[right.question.priority] ||
        left.index - right.index,
    )
    .map(({ question }) => question);
}

export function formatQuestionsAsMessage(questions: FollowUpQuestion[]): string {
  const questionTexts = questions
    .map((question) => question.text.trim())
    .filter(Boolean);
  if (!questionTexts.length) return "";

  return [
    "Hi! Thanks for sharing the project details. I have a few quick questions to make sure I understand what you need:",
    "",
    ...questionTexts.map((question, index) => `${index + 1}. ${question}`),
    "",
    "Thanks!",
  ].join("\n");
}
