import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";
import { changeRequirementStatus, validateConfirmedEvidence } from "../src/lib/requirements.ts";

test("allows a reviewed detail to be confirmed without changing its source quote", () => {
  const original = analyzeRequest("We need a contact form.");
  const feature = original.requirements.find((item) => item.category === "features");
  assert.ok(feature);

  const updated = changeRequirementStatus(original, feature.id, "confirmed", "We need a contact form.");
  const changed = updated.requirements.find((item) => item.id === feature.id);

  assert.equal(changed?.status, "confirmed");
  assert.match(updated.summary, /Confirmed feature scope: contact form/);
  assert.equal(changed?.evidence, feature.evidence);
  assert.match(changed?.explanation ?? "", /exact source quote/);
});

test("updates the project summary when a feature needs more confirmation", () => {
  const original = analyzeRequest("We need a contact form.");
  const feature = original.requirements.find((item) => item.category === "features");
  assert.ok(feature);

  const updated = changeRequirementStatus(original, feature.id, "unclear", "We need a contact form.");

  assert.match(updated.summary, /Feature scope needs confirmation: contact form/);
});

test("does not confirm an unspecified feature without an exact source quote", () => {
  const original = analyzeRequest("Build a website.");
  const feature = original.requirements.find((item) => item.category === "features");
  assert.ok(feature);

  const updated = changeRequirementStatus(original, feature.id, "confirmed", "Build a website.");
  const changed = updated.requirements.find((item) => item.id === feature.id);

  assert.equal(changed?.status, "unclear");
  assert.match(updated.summary, /Feature scope needs confirmation/);
  assert.doesNotMatch(updated.summary, /Confirmed feature scope: Not specified/);
});

test("keeps edited details unclear unless the exact edited item appears in the source", () => {
  const original = analyzeRequest("We need a contact form.");
  const pages = original.requirements.find((item) => item.category === "pages");
  assert.ok(pages);
  const updated = changeRequirementStatus(
    { ...original, requirements: original.requirements.map((item) =>
      item.id === pages.id
        ? { ...item, item: "Home page", editedByUser: true }
        : item,
    ) },
    pages.id,
    "confirmed",
    "We need a contact form.",
  );
  const changed = updated.requirements.find((item) => item.id === pages.id);

  assert.equal(changed?.status, "unclear");
  assert.match(changed?.explanation ?? "", /Edited by you/);
});

test("attaches an exact client quote when confirming an edited item that appears in the source", () => {
  const sourceText = "We need a gallery.";
  const original = analyzeRequest(sourceText);
  const feature = original.requirements.find((item) => item.category === "features");
  assert.ok(feature);
  const edited = {
    ...original,
    requirements: original.requirements.map((item) =>
      item.id === feature.id
        ? {
            ...item,
            item: "gallery",
            status: "unclear" as const,
            evidence: "",
            evidenceStart: null,
            evidenceEnd: null,
            editedByUser: true,
          }
        : item,
    ),
  };

  const updated = changeRequirementStatus(edited, feature.id, "confirmed", sourceText);
  const changed = updated.requirements.find((item) => item.id === feature.id);

  assert.equal(changed?.status, "confirmed");
  assert.equal(sourceText.slice(changed?.evidenceStart!, changed?.evidenceEnd!), "gallery");
});

test("demotes a confirmed item when its evidence no longer matches the client message", () => {
  const original = analyzeRequest("We need a contact form.");
  const feature = original.requirements.find((item) => item.category === "features");
  assert.ok(feature);
  const edited = {
    ...original,
    requirements: original.requirements.map((item) =>
      item.id === feature.id ? { ...item, evidence: "We need a checkout." } : item,
    ),
  };

  const updated = validateConfirmedEvidence(edited, "We need a contact form.");

  assert.equal(updated.requirements.find((item) => item.id === feature.id)?.status, "unclear");
});
