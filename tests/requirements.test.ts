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
  assert.equal(changed?.evidence, feature.evidence);
  assert.match(changed?.explanation ?? "", /quoted source/);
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
