import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";
import { mergeReplyAnalysis } from "../src/lib/replies.ts";

test("marks a client reply that reverses a confirmed feature as a conflict", () => {
  const originalText = "Include a gallery.";
  const replyText = "No gallery for now.";
  const sourceText = `${originalText}\n\n${replyText}`;
  const original = analyzeRequest(originalText);
  const merged = mergeReplyAnalysis(
    original,
    analyzeRequest(sourceText),
    analyzeRequest(replyText),
    sourceText,
    originalText.length + 2,
  );
  const feature = merged.analysis.requirements.find((item) => item.category === "features");

  assert.equal(feature?.status, "unclear");
  assert.equal(feature?.conflict, true);
  assert.match(feature?.item ?? "", /Earlier: gallery/);
  assert.match(feature?.item ?? "", /reply: gallery \(not needed\)/);
  assert.ok(merged.changes.some((change) => change.category === "features"));
  assert.equal(
    sourceText.slice(feature?.evidenceStart ?? -1, feature?.evidenceEnd ?? -1),
    feature?.evidence,
  );
});

test("flags a changed budget answer instead of replacing the earlier amount", () => {
  const originalText = "Budget is $5,000.";
  const replyText = "Budget is $8,000.";
  const sourceText = `${originalText}\n\n${replyText}`;
  const original = analyzeRequest(originalText);
  const merged = mergeReplyAnalysis(
    original,
    analyzeRequest(sourceText),
    analyzeRequest(replyText),
    sourceText,
    originalText.length + 2,
  );
  const budget = merged.analysis.requirements.find((item) => item.category === "budget");

  assert.equal(budget?.status, "unclear");
  assert.equal(budget?.conflict, true);
  assert.match(budget?.item ?? "", /Earlier: \$5,000/);
  assert.match(budget?.item ?? "", /reply: \$8,000/);
});

test("keeps user-edited requirement text when a client reply is re-analysed", () => {
  const originalText = "We need a gallery.";
  const replyText = "Budget is $5,000.";
  const sourceText = `${originalText}\n\n${replyText}`;
  const original = analyzeRequest(originalText);
  const edited = {
    ...original,
    requirements: original.requirements.map((requirement) =>
      requirement.category === "features"
        ? {
            ...requirement,
            item: "Client gallery",
            status: "unclear" as const,
            evidence: "",
            evidenceStart: null,
            evidenceEnd: null,
            editedByUser: true,
          }
        : requirement,
    ),
  };
  const merged = mergeReplyAnalysis(
    edited,
    analyzeRequest(sourceText),
    analyzeRequest(replyText),
    sourceText,
    originalText.length + 2,
  );
  const feature = merged.analysis.requirements.find((item) => item.category === "features");

  assert.equal(feature?.item, "Client gallery");
  assert.equal(feature?.status, "unclear");
  assert.equal(feature?.editedByUser, true);
});

test("promotes an edited item only when an exact matching phrase appears in client messages", () => {
  const originalText = "We need a gallery.";
  const replyText = "The gallery is essential.";
  const sourceText = `${originalText}\n\n${replyText}`;
  const original = analyzeRequest(originalText);
  const edited = {
    ...original,
    requirements: original.requirements.map((requirement) =>
      requirement.category === "features"
        ? {
            ...requirement,
            item: "gallery",
            status: "unclear" as const,
            evidence: "",
            evidenceStart: null,
            evidenceEnd: null,
            editedByUser: true,
          }
        : requirement,
    ),
  };
  const merged = mergeReplyAnalysis(
    edited,
    analyzeRequest(sourceText),
    analyzeRequest(replyText),
    sourceText,
    originalText.length + 2,
  );
  const feature = merged.analysis.requirements.find((item) => item.category === "features");

  assert.equal(feature?.item, "gallery");
  assert.equal(feature?.status, "confirmed");
  assert.equal(feature?.editedByUser, true);
  assert.equal(sourceText.slice(feature.evidenceStart!, feature.evidenceEnd!), feature.evidence);
});
