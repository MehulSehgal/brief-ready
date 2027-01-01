import assert from "node:assert/strict";
import test from "node:test";
import {
  AnalysisValidationError,
  findEvidence,
  validateAnalysis,
} from "../src/lib/server/validateAnalysis.ts";

function payload(evidence: string) {
  return {
    summary: "A website request with a contact form.",
    requirements: [
      {
        category: "features",
        item: "Contact form",
        status: "confirmed",
        evidence,
        explanation: "The client specifically mentioned this feature.",
      },
    ],
    questions: [],
  };
}

test("matches evidence across whitespace and returns the exact source span", () => {
  const request = "Please add a\ncontact form.";
  const match = findEvidence(request, "add a contact form.");

  assert.deepEqual(match, {
    quote: "add a\ncontact form.",
    start: 7,
    end: 26,
  });
});

test("downgrades unsupported confirmed requirements and adds missing checklist categories", () => {
  const result = validateAnalysis(payload("a custom dashboard"), "Please add a contact form.");
  const feature = result.requirements.find((item) => item.category === "features");

  assert.equal(feature?.status, "unclear");
  assert.equal(feature?.evidence, "");
  assert.equal(feature?.evidenceStart, null);
  assert.equal(result.requirements.length, 8);
  assert.equal(result.requirements.filter((item) => item.status === "missing").length, 7);
  assert.ok(result.questions.some((question) => question.relatedCategory === "pages"));
});

test("rejects AI payloads with unexpected fields", () => {
  assert.throws(
    () => validateAnalysis({ ...payload("contact form"), extra: true }, "contact form"),
    AnalysisValidationError,
  );
});
