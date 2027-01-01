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
