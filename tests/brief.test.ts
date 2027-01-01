import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";
import {
  createBrief,
  formatBrief,
  formatClientBrief,
  syncBriefWithAnalysis,
} from "../src/lib/brief.ts";

test("updates generated brief sections after a requirement changes", () => {
  const original = analyzeRequest("We need a contact form.");
  const questions = original.questions;
  const currentBrief = createBrief(original, questions);
  const updated = {
    ...original,
    requirements: original.requirements.map((requirement) =>
      requirement.category === "features"
        ? { ...requirement, item: "Contact form and spam protection", status: "unclear" as const }
        : requirement,
    ),
  };

  const synchronized = syncBriefWithAnalysis(currentBrief, original, updated, questions);

  assert.match(synchronized.confirmed, /None identified/);
  assert.match(synchronized.unclear, /Contact form and spam protection/);
  assert.match(synchronized.overview, /Feature scope needs confirmation/);
});

test("preserves brief sections the user already customized", () => {
  const original = analyzeRequest("We need a contact form.");
  const currentBrief = { ...createBrief(original, original.questions), overview: "My custom overview." };
  const updated = {
    ...original,
    requirements: original.requirements.map((requirement) =>
      requirement.category === "features" ? { ...requirement, item: "Updated form" } : requirement,
    ),
  };

  const synchronized = syncBriefWithAnalysis(currentBrief, original, updated, original.questions);

  assert.equal(synchronized.overview, "My custom overview.");
  assert.match(synchronized.confirmed, /Updated form/);
});

test("formats every editable brief section for plain-text export", () => {
  const brief = createBrief(analyzeRequest("We need a contact form."), []);
  const text = formatBrief(brief);

  for (const heading of [
    "PROJECT OVERVIEW",
    "CONFIRMED REQUIREMENTS",
    "UNCLEAR REQUIREMENTS",
    "MISSING INFORMATION",
    "CLIENT RESPONSIBILITIES",
    "QUESTIONS TO ASK",
    "DEFINITION OF DONE",
  ]) {
    assert.ok(text.includes(heading), heading);
  }
});

test("formats a client brief without source quotes or duplicate items", () => {
  const brief = createBrief(analyzeRequest("We need a contact form."), []);
  const clientVersion = formatClientBrief({
    ...brief,
    confirmed: [
      "• Features: contact form — “We need a contact form.”",
      "• Features: contact form — “We need a contact form again.”",
    ].join("\n"),
    questions: "1. Which pages should we include?\n2. Which pages should we include?",
  });

  assert.doesNotMatch(clientVersion, /—\s+“[^”]*”/);
  assert.equal((clientVersion.match(/Features: contact form/g) ?? []).length, 1);
  assert.match(clientVersion, /1\. Which pages should we include\?/);
  assert.doesNotMatch(clientVersion, /2\. Which pages should we include\?/);
});
