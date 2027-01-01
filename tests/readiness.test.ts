import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";
import { getProjectReadiness } from "../src/lib/readiness.ts";

test("lists missing pages, deadline, and budget as reasons to answer questions", () => {
  const readiness = getProjectReadiness(analyzeRequest("Build a website."));

  assert.equal(readiness.status, "Needs answers");
  for (const category of ["Pages:", "Deadline:", "Budget:"]) {
    assert.ok(readiness.reasons.some((reason) => reason.startsWith(category)), category);
  }
});

test("reports conflicting client messages as high risk", () => {
  const readiness = getProjectReadiness(analyzeRequest("Include a gallery. No gallery for now."));

  assert.equal(readiness.status, "High risk");
  assert.ok(readiness.reasons.some((reason) => reason.includes("conflicting client messages")));
});

test("reports ready only when every analyzed requirement is confirmed", () => {
  const readiness = getProjectReadiness(analyzeRequest(
    "Pages: home and about. Include a contact form. The client will provide the logo. Use a blue color theme. Deliver by June 1, 2030. Budget is $5,000. Done when the client approves the launch.",
  ));

  assert.equal(readiness.status, "Ready");
  assert.deepEqual(readiness.reasons, []);
});
