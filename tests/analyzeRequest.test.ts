import assert from "node:assert/strict";
import test from "node:test";
import { analyzeRequest } from "../src/lib/server/analyzeRequest.ts";
import { MAX_REQUEST_LENGTH } from "../src/types.ts";

test("analyzes the example request and quotes exact original sentences", () => {
  const request = "Build a modern website quickly. We need a contact form and a gallery. I will send the photos.";
  const result = analyzeRequest(request);
  const requirements = Object.fromEntries(
    result.requirements.map((requirement) => [requirement.category, requirement]),
  );

  assert.equal(requirements.features.item, "contact form, gallery");
  assert.equal(requirements.features.status, "confirmed");
  assert.equal(requirements.design.status, "unclear");
  assert.equal(requirements.deadline.status, "unclear");
  assert.equal(requirements.pages.status, "missing");
  assert.match(result.summary, /Confirmed feature scope: contact form, gallery/);
  assert.match(result.summary, /Still to confirm: Pages/);
  assert.doesNotMatch(result.summary, /Found \d+ of 8 categories/);
  assert.match(
    analyzeRequest("Build a website.").summary,
    /Feature scope has not been specified/,
  );
  assert.equal(result.questions[0].relatedCategory, "pages");
  assert.equal(result.requirements.length, 8);
  for (const requirement of result.requirements) {
    if (requirement.evidence) {
      assert.equal(
        request.slice(requirement.evidenceStart!, requirement.evidenceEnd!),
        requirement.evidence,
      );
    }
  }
});

test("recognizes explicit pages, dates, budgets, assignments, and completion criteria", () => {
  const request = "Pages: home and about. Include a contact form by March 20, 2027. Budget is $5,000. Client will send the logo. Done when the client approves the launch.";
  const requirements = Object.fromEntries(
    analyzeRequest(request).requirements.map((requirement) => [requirement.category, requirement]),
  );

  assert.equal(requirements.pages.item, "home, about");
  assert.equal(requirements.features.status, "confirmed");
  assert.equal(requirements.deadline.status, "confirmed");
  assert.equal(requirements.budget.status, "confirmed");
  assert.equal(requirements.responsibilities.status, "confirmed");
  assert.equal(requirements.definition_of_done.status, "confirmed");
});

test("recognizes common commerce and account features", () => {
  const features = analyzeRequest(
    "Include a shopping cart, product reviews, and social login.",
  ).requirements.find((item) => item.category === "features");

  assert.equal(features?.status, "confirmed");
  assert.equal(features?.item, "shopping cart, product reviews, social login");
});

test("recognizes common content, media, and brand assets", () => {
  const content = analyzeRequest(
    "The client will provide product images, video clips, and brand guidelines.",
  ).requirements.find((item) => item.category === "content");

  assert.equal(content?.status, "confirmed");
  assert.equal(content?.item, "product images, video clips, brand guidelines");
});

test("recognizes responsibility statements in active and passive voice", () => {
  for (const request of [
    "The client is responsible for supplying the copy.",
    "The client provides the final images.",
    "The logo is supplied by the client.",
  ]) {
    const responsibility = analyzeRequest(request)
      .requirements.find((item) => item.category === "responsibilities");
    assert.equal(responsibility?.status, "confirmed", request);
    assert.ok(responsibility?.evidence);
  }
});

test("requires an explicit completion condition instead of treating launch as done", () => {
  const launchOnly = analyzeRequest("Launch the site on March 20.")
    .requirements.find((item) => item.category === "definition_of_done");
  const successCondition = analyzeRequest("Success means the checkout works end to end.")
    .requirements.find((item) => item.category === "definition_of_done");

  assert.equal(launchOnly?.status, "missing");
  assert.equal(successCondition?.status, "confirmed");
});

test("does not infer pages from feature names and preserves excluded feature statements", () => {
  const pages = analyzeRequest("We need a contact form and a gallery.");
  const pageListWithFeature = analyzeRequest("Pages include a contact form and a gallery.");
  const excluded = analyzeRequest("We do not need a gallery.");
  const suffixExcluded = analyzeRequest("The gallery is not required.");
  const omitted = analyzeRequest("Omit the gallery from the first version.");

  assert.equal(pages.requirements.find((item) => item.category === "pages")?.status, "missing");
  assert.equal(
    pageListWithFeature.requirements.find((item) => item.category === "pages")?.status,
    "missing",
  );
  assert.equal(
    excluded.requirements.find((item) => item.category === "features")?.item,
    "gallery (not needed)",
  );
  assert.equal(
    suffixExcluded.requirements.find((item) => item.category === "features")?.item,
    "gallery (not needed)",
  );
  assert.equal(
    omitted.requirements.find((item) => item.category === "features")?.item,
    "gallery (not needed)",
  );
  assert.equal(
    analyzeRequest("No gallery for now.")
      .requirements.find((item) => item.category === "features")?.item,
    "gallery (not needed)",
  );
});

test("treats likely typos as unclear and quotes the original spelling", () => {
  const requirements = Object.fromEntries(
    analyzeRequest("Use a modren visual style. Include a gallary. The budjet is $5,000.")
      .requirements.map((requirement) => [requirement.category, requirement]),
  );

  for (const category of ["design", "features", "budget"]) {
    assert.equal(requirements[category].status, "unclear");
  }
  assert.match(requirements.design.evidence, /modren/);
  assert.match(requirements.features.evidence, /gallary/);
  assert.match(requirements.budget.evidence, /budjet/);
});

test("finds details near the end of a long request without treating context as content", () => {
  const request = `${"Additional context. ".repeat(450)}Include a gallery.`;
  const requirements = Object.fromEntries(
    analyzeRequest(request).requirements.map((requirement) => [requirement.category, requirement]),
  );

  assert.equal(requirements.features.status, "confirmed");
  assert.ok(
    typeof requirements.features.evidenceStart === "number" &&
      requirements.features.evidenceStart > 8_000,
  );
  assert.equal(requirements.content.status, "missing");
});

test("marks conflicting feature instructions and multiple deadlines unclear", () => {
  const conflict = analyzeRequest("Include a gallery. No gallery for now.")
    .requirements.find((item) => item.category === "features");
  const deadlines = analyzeRequest(
    "Deadline is June 1, 2027. Actually, deliver by July 1, 2027.",
  ).requirements.find((item) => item.category === "deadline");
  const repeatedDeadline = analyzeRequest(
    "Deadline: June 1, 2027. Deliver by June 1, 2027.",
  ).requirements.find((item) => item.category === "deadline");

  assert.equal(conflict?.status, "unclear");
  assert.match(conflict?.item ?? "", /Conflicting mentions/);
  assert.equal(deadlines?.status, "unclear");
  assert.match(deadlines?.explanation ?? "", /multiple deadline statements/);
  assert.equal(repeatedDeadline?.status, "confirmed");
});

test("keeps approximate budget and generic content mentions unclear", () => {
  const requirements = Object.fromEntries(
    analyzeRequest("We need content. The budget is about $5k.")
      .requirements.map((requirement) => [requirement.category, requirement]),
  );

  assert.equal(requirements.content.status, "unclear");
  assert.equal(requirements.budget.status, "unclear");
});

test("keeps both ends of explicit budget ranges", () => {
  for (const request of [
    "Budget is $5,000-$10,000.",
    "The budget is between $5k and $10k.",
  ]) {
    const budget = analyzeRequest(request).requirements.find((item) => item.category === "budget");

    assert.equal(budget?.status, "confirmed", request);
    assert.match(budget?.item ?? "", /5/);
    assert.match(budget?.item ?? "", /10/);
    assert.ok(budget?.evidence.includes("$10"));
  }
});

test("keeps approximate and bounded budgets open for confirmation", () => {
  for (const request of [
    "Budget is approximately $5,000.",
    "The budget is up to $5,000.",
    "The budget is at least $5,000.",
    "Budget is around $5k-$10k.",
  ]) {
    const budget = analyzeRequest(request).requirements.find((item) => item.category === "budget");
    assert.equal(budget?.status, "unclear", request);
  }

  const exact = analyzeRequest("Budget is $5,000.")
    .requirements.find((item) => item.category === "budget");
  assert.equal(exact?.status, "confirmed");
});

test("treats relative timing as unclear until a calendar date is agreed", () => {
  for (const phrase of ["as soon as possible", "next month", "within a week", "urgent"]) {
    const deadline = analyzeRequest(`Please deliver the website ${phrase}.`)
      .requirements.find((item) => item.category === "deadline");

    assert.equal(deadline?.status, "unclear", phrase);
    assert.equal(deadline?.evidence.includes(phrase), true, phrase);
  }
});

test("quotes vague design words in the follow-up question", () => {
  const questions = analyzeRequest("Use a modern and clean style.")
    .questions;
  const designQuestion = questions.find((question) => question.relatedCategory === "design");

  assert.equal(
    designQuestion?.text,
    "When you say 'modern' and 'clean', is there a site you like?",
  );
});

test("does not confirm impossible calendar dates", () => {
  const invalid = analyzeRequest("Deliver by February 30, 2027.")
    .requirements.find((item) => item.category === "deadline");
  const leapYear = analyzeRequest("Deliver by February 29, 2028.")
    .requirements.find((item) => item.category === "deadline");

  assert.equal(invalid?.status, "unclear");
  assert.equal(invalid?.evidence, "Deliver by February 30, 2027.");
  assert.equal(leapYear?.status, "confirmed");
});

test("rejects empty and oversized requests", () => {
  assert.throws(() => analyzeRequest("   "), /Paste a client request/);
  assert.throws(() => analyzeRequest("a".repeat(MAX_REQUEST_LENGTH + 1)), /characters/);
  assert.equal(
    analyzeRequest("The headline is ready.")
      .requirements.find((item) => item.category === "deadline")?.status,
    "missing",
  );
});
