import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";

const messyMessages = [
  {
    name: "misspellings stay unclear",
    message: "Use a modren style, add a gallary, and the budjet is $5,000.",
    expected: { design: "unclear", features: "unclear", budget: "unclear" },
  },
  {
    name: "negated features remain explicit",
    message: "No gallery for now.",
    expected: { features: "confirmed" },
  },
  {
    name: "opposite feature instructions are conflicts",
    message: "Include a gallery. No gallery for now.",
    expected: { features: "unclear" },
  },
  {
    name: "long messages retain late details",
    message: `${"Additional context. ".repeat(400)}Include a gallery.`,
    expected: { features: "confirmed" },
  },
] as const;

test("messy sample messages have their expected rule-based outcomes", () => {
  for (const sample of messyMessages) {
    const requirements = Object.fromEntries(
      analyzeRequest(sample.message).requirements.map((requirement) => [
        requirement.category,
        requirement,
      ]),
    );
    for (const [category, status] of Object.entries(sample.expected)) {
      assert.equal(requirements[category].status, status, sample.name);
    }
    for (const requirement of Object.values(requirements)) {
      if (requirement.status === "confirmed") {
        assert.equal(
          sample.message.slice(requirement.evidenceStart!, requirement.evidenceEnd!),
          requirement.evidence,
          sample.name,
        );
      }
    }
    if (sample.name === "opposite feature instructions are conflicts") {
      assert.equal(requirements.features.conflict, true);
    }
  }
});
