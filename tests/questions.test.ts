import assert from "node:assert/strict";
import test from "node:test";
import { sortQuestionsByPriority } from "../src/lib/questions.ts";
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
