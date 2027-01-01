import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";
import { changeRequirementStatus } from "../src/lib/requirements.ts";

test("allows a reviewed detail to be confirmed without changing its source quote", () => {
  const original = analyzeRequest("We need a contact form.");
  const feature = original.requirements.find((item) => item.category === "features");
  assert.ok(feature);

  const updated = changeRequirementStatus(original, feature.id, "confirmed");
  const changed = updated.requirements.find((item) => item.id === feature.id);

  assert.equal(changed?.status, "confirmed");
  assert.match(updated.summary, /Confirmed feature scope: contact form/);
  assert.equal(changed?.evidence, feature.evidence);
  assert.match(changed?.explanation ?? "", /quoted source/);
});

test("updates the project summary when a feature needs more confirmation", () => {
  const original = analyzeRequest("We need a contact form.");
  const feature = original.requirements.find((item) => item.category === "features");
  assert.ok(feature);

  const updated = changeRequirementStatus(original, feature.id, "unclear");

  assert.match(updated.summary, /Feature scope needs confirmation: contact form/);
});

test("does not imply feature details were recorded when confirming an unspecified feature", () => {
  const original = analyzeRequest("Build a website.");
  const feature = original.requirements.find((item) => item.category === "features");
  assert.ok(feature);

  const updated = changeRequirementStatus(original, feature.id, "confirmed");

  assert.match(updated.summary, /details are not recorded/);
  assert.doesNotMatch(updated.summary, /Confirmed feature scope: Not specified/);
});

test("labels user confirmation without a source quote", () => {
  const original = analyzeRequest("We need a contact form.");
  const pages = original.requirements.find((item) => item.category === "pages");
  assert.ok(pages);

  const updated = changeRequirementStatus(
    { ...original, requirements: original.requirements.map((item) =>
      item.id === pages.id ? { ...item, item: "Home page" } : item,
    ) },
    pages.id,
    "confirmed",
  );
  const changed = updated.requirements.find((item) => item.id === pages.id);

  assert.equal(changed?.status, "confirmed");
  assert.equal(changed?.evidence, "");
  assert.match(changed?.explanation ?? "", /client follow-up/);
});
