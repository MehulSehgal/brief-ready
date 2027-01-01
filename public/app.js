const exampleRequest =
  "Build a modern website quickly. We need a contact form and a gallery. I will send the photos.";

const requestInput = document.querySelector("#request-input");
const count = document.querySelector("#character-count");
const analyzeButton = document.querySelector("#analyze-button");
const analyzeLabel = document.querySelector("#analyze-label");
const exampleButton = document.querySelector("#example-button");
const errorMessage = document.querySelector("#error-message");
const findingsContainer = document.querySelector("#findings");
const questionsList = document.querySelector("#questions-list");
const copyButton = document.querySelector("#copy-button");
const copyLabel = document.querySelector("#copy-label");
const progressBar = document.querySelector("#readiness-progress");
const progressTrack = document.querySelector(".readiness-track");

let latestResult = null;
let copyTimeout = null;

function updateCount() {
  count.textContent = `${requestInput.value.length.toLocaleString()} / 10,000`;
}

function makeEvidenceButton(evidence, finding) {
  const button = document.createElement("button");
  button.className = "evidence-button";
  button.type = "button";
  button.textContent = `“${evidence.quote}”`;
  button.title = "Show these exact words in the original request";
  button.addEventListener("click", () => jumpToEvidence(evidence));
  button.setAttribute("aria-label", `${finding.label} evidence: ${evidence.quote}`);
  return button;
}

function jumpToEvidence(evidence) {
  const input = requestInput;
  input.focus();
  input.setSelectionRange(evidence.start, evidence.end);
  input.scrollIntoView({ behavior: "smooth", block: "center" });
}

function renderFindings(findings) {
  findingsContainer.replaceChildren();
  for (const finding of findings) {
    const row = document.createElement("section");
    row.className = `finding ${finding.status}`;

    const header = document.createElement("div");
    header.className = "finding-top";
    const label = document.createElement("span");
    label.className = "finding-label";
    label.textContent = finding.label;
    const status = document.createElement("span");
    status.className = "finding-status";
    status.textContent = finding.status;
    header.append(label, status);

    const value = document.createElement("textarea");
    value.className = "finding-value";
    value.setAttribute("aria-label", `Editable ${finding.label}`);
    value.rows = Math.max(1, Math.min(3, Math.ceil(finding.value.length / 62)));
    value.value = finding.value;

    row.append(header, value);
    if (finding.evidence.length) {
      const evidenceList = document.createElement("div");
      evidenceList.className = "evidence-list";
      for (const evidence of finding.evidence) {
        evidenceList.append(makeEvidenceButton(evidence, finding));
      }
      row.append(evidenceList);
    }
    findingsContainer.append(row);
  }
}

function renderQuestions(questions) {
  questionsList.replaceChildren();
  document.querySelector("#question-count").textContent = `· ${questions.length}`;
  if (!questions.length) {
    const item = document.createElement("li");
    item.className = "question-placeholder";
    item.textContent = "Everything is settled. You're ready for a final human review.";
    questionsList.append(item);
    return;
  }
  for (const item of questions) {
    const question = document.createElement("li");
    question.textContent = item.question;
    questionsList.append(question);
  }
}

function renderReadiness(readiness) {
  document.querySelector("#settled-count").textContent = readiness.settled;
  document.querySelector("#total-count").textContent = readiness.total;
  document.querySelector("#readiness-caption").textContent =
    readiness.settled === readiness.total
      ? "All checklist decisions have an explicit answer. Give it a human review."
      : "Confirmed means the client's own words back it up.";
  progressBar.style.width = `${(readiness.settled / readiness.total) * 100}%`;
  progressTrack.setAttribute("aria-valuemax", readiness.total);
  progressTrack.setAttribute("aria-valuenow", readiness.settled);
}

async function analyze() {
  errorMessage.hidden = true;
  errorMessage.textContent = "";
  analyzeButton.disabled = true;
  analyzeLabel.textContent = "Building your brief…";
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request: requestInput.value }),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "We couldn't analyze that request.");
    }
    latestResult = result;
    renderFindings(result.findings);
    renderQuestions(result.questions);
    renderReadiness(result.readiness);
    copyButton.disabled = false;
  } catch (error) {
    errorMessage.textContent =
      error instanceof Error ? error.message : "Something went wrong. Please try again.";
    errorMessage.hidden = false;
  } finally {
    analyzeButton.disabled = false;
    analyzeLabel.textContent = "Build my brief";
  }
}

function buildCopyText() {
  const fields = [...findingsContainer.querySelectorAll(".finding")].map((row) => {
    const label = row.querySelector(".finding-label").textContent;
    const value = row.querySelector(".finding-value").value.trim();
    return `${label}: ${value}`;
  });
  const questions = [...questionsList.querySelectorAll("li:not(.question-placeholder)")].map(
    (item, index) => `${index + 1}. ${item.textContent}`,
  );
  return [
    "PROJECT BRIEF",
    ...fields,
    "",
    "QUESTIONS TO CONFIRM",
    ...(questions.length ? questions : ["No open questions."]),
  ].join("\n");
}

async function copyBrief() {
  if (!latestResult) return;
  try {
    await navigator.clipboard.writeText(buildCopyText());
    copyLabel.textContent = "Copied!";
    if (copyTimeout) window.clearTimeout(copyTimeout);
    copyTimeout = window.setTimeout(() => {
      copyLabel.textContent = "Copy brief";
      copyTimeout = null;
    }, 1800);
  } catch {
    errorMessage.textContent = "Clipboard access was blocked. Please copy the brief manually.";
    errorMessage.hidden = false;
  }
}

requestInput.addEventListener("input", updateCount);
analyzeButton.addEventListener("click", analyze);
exampleButton.addEventListener("click", () => {
  requestInput.value = exampleRequest;
  updateCount();
  analyze();
});
copyButton.addEventListener("click", copyBrief);

requestInput.value = exampleRequest;
updateCount();
analyze();
