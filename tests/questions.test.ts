import assert from "node:assert/strict";
import test from "node:test";
import { formatQuestionsAsMessage, sortQuestionsByPriority } from "../src/lib/questions.ts";
import type { FollowUpQuestion } from "../src/types.ts";

const questions: FollowUpQuestion[] = [
  { id: "low", text: "Low priority", priority: "low", relatedCategory: "design" },
  { id: "high", text: "High priority", priority: "high", relatedCategory: "pages" },
  { id: "medium", text: "Medium priority", priority: "medium", relatedCategory: "budget" },
  { id: "low-2", text: "Another low", priority: "low", relatedCategory: "definition_of_done" },
];

test("orders questions by priority without changing order within a priority", () => {
  assert.deepEqual(
    sortQuestionsByPriority(questions).map((question) => question.id),
    ["high", "medium", "low", "low-2"],
  );
});

test("formats non-empty questions as a friendly plain-text message", () => {
  const message = formatQuestionsAsMessage([
    questions[0],
    { ...questions[1], text: "  What pages should we include?  " },
    { ...questions[2], text: " \n " },
  ]);

  assert.equal(
    message,
    "Hi! Thanks for sharing the project details. I have a few quick questions to make sure I understand what you need:\n\n1. Low priority\n2. What pages should we include?\n\nThanks!",
  );
  assert.equal(formatQuestionsAsMessage([]), "");
});
