import { useMemo, useState, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  Check,
  CircleHelp,
  Copy,
  Download,
  Pencil,
  Plus,
  Printer,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  formatClientBrief,
  formatBrief,
  summarizeProject,
  syncBriefWithAnalysis,
} from "../lib/brief.ts";
import { formatQuestionsAsMessage } from "../lib/questions.ts";
import {
  categoryLabel,
  type AnalysisChange,
  type AnalysisResult,
  type FollowUpQuestion,
  type ProjectBrief,
  type Requirement,
  type RequirementFilter,
  type RequirementStatus,
} from "../types.ts";
import { changeRequirementStatus } from "../lib/requirements.ts";
import { getProjectReadiness } from "../lib/readiness.ts";
import {
  deleteBriefFromHistory,
  listSavedBriefs,
  saveBriefToHistory,
  type SavedBrief,
} from "../lib/history.ts";
import ProjectBriefEditor from "./ProjectBriefEditor.tsx";
import QuestionsPanel from "./QuestionsPanel.tsx";

interface AnalysisDashboardProps {
  originalRequest: string;
  clientMessages: string[];
  analysis: AnalysisResult;
  onAnalysisChange: (analysis: AnalysisResult) => void;
  changes: AnalysisChange[];
  onClientReply: (reply: string) => void;
  questions: FollowUpQuestion[];
  onQuestionsChange: (questions: FollowUpQuestion[]) => void;
  brief: ProjectBrief;
  onBriefChange: (brief: ProjectBrief) => void;
  onOpenSavedBrief: (brief: SavedBrief) => void;
  onNewAnalysis: () => void;
}

const filterOptions: { id: RequirementFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "confirmed", label: "Confirmed" },
  { id: "unclear", label: "Unclear" },
  { id: "missing", label: "Missing" },
];

type ResultsTab = "requirements" | "questions" | "brief";

const resultsTabs: { id: ResultsTab; label: string }[] = [
  { id: "requirements", label: "Requirements" },
  { id: "questions", label: "Questions" },
  { id: "brief", label: "Brief" },
];

export default function AnalysisDashboard({
  originalRequest,
  clientMessages,
  analysis,
  onAnalysisChange,
  changes,
  onClientReply,
  questions,
  onQuestionsChange,
  brief,
  onBriefChange,
  onOpenSavedBrief,
  onNewAnalysis,
}: AnalysisDashboardProps) {
  const [filter, setFilter] = useState<RequirementFilter>("all");
  const [activeTab, setActiveTab] = useState<ResultsTab>("requirements");
  const [activeRequirementId, setActiveRequirementId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isEditingBrief, setIsEditingBrief] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const [savedBriefs, setSavedBriefs] = useState<SavedBrief[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const readiness = getProjectReadiness(analysis);

  const visibleRequirements = useMemo(
    () =>
      analysis.requirements.filter(
        (requirement) => filter === "all" || requirement.status === filter,
      ),
    [analysis.requirements, filter],
  );

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex: number;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % resultsTabs.length;
    else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + resultsTabs.length) % resultsTabs.length;
    }
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = resultsTabs.length - 1;
    else return;

    event.preventDefault();
    const nextTab = resultsTabs[nextIndex];
    setActiveTab(nextTab.id);
    document.getElementById(`results-tab-${nextTab.id}`)?.focus();
  }

  function editRequirement(id: string, item: string) {
    const requirements: Requirement[] = analysis.requirements.map((requirement) =>
      requirement.id === id
        ? {
            ...requirement,
            item,
            status: "unclear",
            evidence: "",
            evidenceStart: null,
            evidenceEnd: null,
            editedByUser: true,
            explanation: "Edited by you. Confirm only if this exact detail appears in a client message.",
          }
        : requirement,
    );
    const nextAnalysis: AnalysisResult = {
      ...analysis,
      summary: summarizeProject(requirements),
      requirements,
    };
    onAnalysisChange(nextAnalysis);
    onBriefChange(syncBriefWithAnalysis(brief, analysis, nextAnalysis, questions));
  }

  function setRequirementStatus(id: string, status: RequirementStatus) {
    const nextAnalysis = changeRequirementStatus(analysis, id, status, originalRequest);
    onAnalysisChange(nextAnalysis);
    onBriefChange(syncBriefWithAnalysis(brief, analysis, nextAnalysis, questions));
  }

  function submitClientReply() {
    try {
      onClientReply(replyText);
      setReplyText("");
      setReplyError(null);
      setNotice("Client reply re-analysed.");
      window.setTimeout(() => setNotice(null), 3_500);
    } catch (error) {
      setReplyError(error instanceof Error ? error.message : "The reply could not be analyzed.");
    }
  }

  function saveCurrentBrief() {
    const saved: SavedBrief = {
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
      messages: [...clientMessages],
      analysis,
      questions,
      brief,
      changes,
    };
    try {
      setSavedBriefs(saveBriefToHistory(window.localStorage, saved));
      setNotice("Brief saved in this browser only.");
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "The brief could not be saved.");
    }
    window.setTimeout(() => setNotice(null), 3_500);
  }

  function toggleSavedBriefs() {
    if (isHistoryOpen) {
      setIsHistoryOpen(false);
      return;
    }
    try {
      setSavedBriefs(listSavedBriefs(window.localStorage));
      setHistoryError(null);
      setIsHistoryOpen(true);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "Saved briefs could not be opened.");
    }
  }

  function deleteSavedBrief(id: string) {
    try {
      setSavedBriefs(deleteBriefFromHistory(window.localStorage, id));
      setHistoryError(null);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "The saved brief could not be deleted.");
    }
  }

  function showEvidence(requirement: Requirement) {
    setActiveRequirementId(requirement.id);
    const target = document.getElementById(`evidence-${requirement.id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    target?.focus({ preventScroll: true });
  }

  async function copyText(text: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(successMessage);
    } catch {
      setNotice("Clipboard access was blocked. Select and copy the text manually.");
    }
    window.setTimeout(() => setNotice(null), 3_500);
  }

  function downloadBrief() {
    const file = new Blob([formatBrief(brief)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "briefready-project-brief.txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }

  return (
    <main className="dashboard-page">
      <div className="mx-auto max-w-7xl px-5 pb-16 pt-9 sm:px-8">
        <div className="dashboard-heading no-print">
          <div>
            <button className="back-link" onClick={onNewAnalysis}><ArrowLeft size={14} /> New request</button>
            <p className="eyebrow mt-5"><span className="eyebrow-dash" /> STEP 02 <span className="text-slate-300">/</span> REVIEW BEFORE YOU SEND</p>
            <h1 className="page-title">Your brief, <em>with receipts.</em></h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{analysis.summary}</p>
          </div>
          <div className="readiness-panel">
            <div className="flex items-center justify-between gap-3">
              <span className="section-label">PROJECT READINESS</span>
              <span className={`readiness-status ${readiness.status.toLowerCase().replace(" ", "-")}`}>
                {readiness.status}
              </span>
            </div>
            <ul className="readiness-reasons">
              {readiness.reasons.length
                ? readiness.reasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)
                : <li className="readiness-success"><Check size={13} /> All analyzed details are confirmed with no conflicts.</li>}
            </ul>
          </div>
        </div>

        <div
          className="results-tabs no-print"
          role="tablist"
          aria-label="Brief sections"
          aria-orientation="horizontal"
        >
          {resultsTabs.map((tab, index) => (
            <button
              key={tab.id}
              id={`results-tab-${tab.id}`}
              type="button"
              role="tab"
              className="results-tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`results-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          id="results-panel-requirements"
          className="results-tab-panel"
          role="tabpanel"
          aria-labelledby="results-tab-requirements"
          hidden={activeTab !== "requirements"}
        >
          <div className="analysis-grid">
            <section className="source-panel">
              <div className="panel-title">
                  <div><span className="section-label text-coral">THE SOURCE</span><h2>{clientMessages.length > 1 ? "Client messages" : "Original request"}</h2></div>
                <span className="text-xs text-slate-600">Exact wording</span>
              </div>
              <div className="source-legend">
                <span><i className="legend-swatch confirmed" /> Confirmed</span>
                <span><i className="legend-swatch unclear" /> Unclear</span>
                <span><i className="legend-swatch missing" /> Missing in brief</span>
              </div>
              <HighlightedRequest
                request={originalRequest}
                requirements={analysis.requirements}
                activeId={activeRequirementId}
              />
              {clientMessages.length > 1 && (
                <p className="message-order-note">Original request first, followed by client replies in order.</p>
              )}
              <div className="source-note"><CircleHelp size={14} /> Click a quote in the brief to find it here.</div>
              <div className="client-reply-entry no-print">
                <label htmlFor="client-reply" className="section-label">ADD A CLIENT REPLY</label>
                <textarea
                  id="client-reply"
                  className="request-textarea client-reply-textarea"
                  value={replyText}
                  rows={3}
                  placeholder="Paste the client's answer here…"
                  onChange={(event) => setReplyText(event.target.value)}
                />
                {replyError && <p className="reply-error" role="alert">{replyError}</p>}
                <button
                  className="secondary-button compact mt-2"
                  onClick={submitClientReply}
                  disabled={!replyText.trim()}
                >
                  Re-analyse reply
                </button>
              </div>
            </section>

            <section className="requirements-panel">
              <div className="panel-title">
                <div><span className="section-label text-coral">THE FIRST DRAFT</span><h2>Requirements</h2></div>
                <span className="count-pill">{analysis.requirements.length} items</span>
              </div>
              {clientMessages.length > 1 && (
                <section className="reply-changes" aria-live="polite">
                  <h3>What changed after the reply?</h3>
                  {changes.length
                    ? <ul>{changes.map((change) => (
                        <li key={change.category}>
                          <strong>{categoryLabel(change.category)}:</strong>
                          <span> {change.before} → {change.after}</span>
                        </li>
                      ))}</ul>
                    : <p>No requirement changes were detected by the rules.</p>}
                </section>
              )}
              <div className="filter-bar" role="group" aria-label="Filter requirements">
                {filterOptions.map((option) => (
                  <button
                    key={option.id}
                    className={`filter-tab ${filter === option.id ? "active" : ""}`}
                    onClick={() => setFilter(option.id)}
                    aria-pressed={filter === option.id}
                  >
                    {option.label}
                    {option.id !== "all" && <span>{analysis.requirements.filter((item) => item.status === option.id).length}</span>}
                  </button>
                ))}
              </div>
              <div className="requirement-list">
                {visibleRequirements.map((requirement) => (
                  <RequirementCard
                    key={requirement.id}
                    requirement={requirement}
                    active={requirement.id === activeRequirementId}
                    onEdit={(item) => editRequirement(requirement.id, item)}
                    onStatusChange={(status) => setRequirementStatus(requirement.id, status)}
                    onShowEvidence={() => showEvidence(requirement)}
                  />
                ))}
              </div>
            </section>
          </div>
        </div>

        <div
          id="results-panel-questions"
          className="results-tab-panel"
          role="tabpanel"
          aria-labelledby="results-tab-questions"
          hidden={activeTab !== "questions"}
        >
          <section className="questions-panel no-print">
            <div className="panel-title">
              <div><span className="section-label text-coral">THE NEXT CONVERSATION</span><h2>Questions to ask</h2></div>
              <button
                className="subtle-action"
                onClick={() => onQuestionsChange([
                  ...questions,
                  {
                    id: crypto.randomUUID(),
                    text: "",
                    priority: "medium",
                    relatedCategory: "pages",
                    editedByUser: true,
                  },
                ])}
              >
                <Plus size={15} /> Add question
              </button>
            </div>
            <QuestionsPanel
              questions={questions}
              onChange={onQuestionsChange}
              onCopy={() => copyText(
                questions
                  .map((question) => question.text.trim())
                  .filter(Boolean)
                  .map((text, index) => `${index + 1}. ${text}`)
                  .join("\n"),
                "Questions copied.",
              )}
              onCopyAsMessage={() => copyText(
                formatQuestionsAsMessage(questions),
                "Message copied.",
              )}
            />
          </section>
        </div>

        <div
          id="results-panel-brief"
          className="results-tab-panel"
          role="tabpanel"
          aria-labelledby="results-tab-brief"
          hidden={activeTab !== "brief"}
        >
          <section className="printable-brief">
            <div className="panel-title brief-editor-heading no-print">
              <div><span className="section-label text-coral">THE HANDOFF</span><h2>Editable project brief</h2></div>
              <div className="flex flex-wrap gap-2">
                <button className="secondary-button compact" onClick={saveCurrentBrief}>
                  Save brief
                </button>
                <button className="secondary-button compact" onClick={toggleSavedBriefs}>
                  {isHistoryOpen ? "Hide saved briefs" : "Saved briefs"}
                </button>
                <button className="secondary-button compact" onClick={() => setIsEditingBrief((value) => !value)}>
                  <Pencil size={14} /> {isEditingBrief ? "Done editing" : "Edit brief"}
                </button>
                <button className="secondary-button compact" onClick={() => copyText(formatBrief(brief), "Project brief copied.")}>
                  <Copy size={14} /> Copy brief
                </button>
                <button className="secondary-button compact" onClick={downloadBrief}>
                  <Download size={14} /> Download TXT
                </button>
                <button className="secondary-button compact" onClick={() => window.print()}>
                  <Printer size={14} /> Download PDF
                </button>
              </div>
            </div>
            <ProjectBriefEditor
              brief={brief}
              isEditing={isEditingBrief}
              onChange={onBriefChange}
            />
          </section>
          <section className="input-card mt-7 no-print">
            <div className="panel-title">
              <div><span className="section-label text-coral">READY TO SHARE</span><h2>Client version</h2></div>
              <button
                className="secondary-button compact"
                onClick={() => copyText(formatClientBrief(brief), "Client version copied.")}
              >
                <Copy size={14} /> Copy client version
              </button>
            </div>
            <pre className="client-version-preview" aria-label="Client-ready brief preview">
              {formatClientBrief(brief)}
            </pre>
          </section>
          {historyError && <p className="history-error" role="alert">{historyError}</p>}
          {isHistoryOpen && (
            <section className="input-card saved-briefs no-print">
              <div className="panel-title">
                <div><span className="section-label text-coral">THIS BROWSER ONLY</span><h2>Saved briefs</h2></div>
                <span className="text-xs text-slate-600">Saved only when you click Save</span>
              </div>
              {savedBriefs.length ? (
                <ul>
                  {savedBriefs.map((saved) => (
                    <li className="saved-brief-row" key={saved.id}>
                      <div>
                        <strong>{saved.brief.overview || "Project brief"}</strong>
                        <p>{new Date(saved.savedAt).toLocaleString()}</p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button className="secondary-button compact" onClick={() => onOpenSavedBrief(saved)}>Open</button>
                        <button className="secondary-button compact" onClick={() => deleteSavedBrief(saved.id)}>
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="empty-history">No briefs have been saved in this browser.</p>}
            </section>
          )}
        </div>

        {notice && <div className="toast no-print" role="status">{notice}</div>}

        <div className="mt-7 flex items-start gap-2 rounded-xl bg-sand/70 p-4 text-xs leading-5 text-slate-600 no-print">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-coral" />
          <p className="m-0"><strong className="text-ink">Human review matters.</strong> Rules can miss context or unusual phrasing. Confirm the scope with your client before you start work or quote a price.</p>
        </div>
      </div>
    </main>
  );
}

function HighlightedRequest({
  request,
  requirements,
  activeId,
}: {
  request: string;
  requirements: Requirement[];
  activeId: string | null;
}) {
  const activeRequirement = requirements.find((item) => item.id === activeId);
  const evidence = requirements.filter(
    (item) =>
      item.evidence &&
      item.evidenceStart !== null &&
      item.evidenceEnd !== null &&
      request.slice(item.evidenceStart, item.evidenceEnd) === item.evidence,
  );
  const points = Array.from(
    new Set([0, request.length, ...evidence.flatMap((item) => [item.evidenceStart!, item.evidenceEnd!])]),
  ).sort((left, right) => left - right);

  return (
    <div>
      <div id="source-request" className="source-text" role="region" aria-label="Client messages, word for word">
        {points.slice(0, -1).map((start, index) => {
          const end = points[index + 1];
          const activeEvidence = evidence.find(
            (item) => item.evidenceStart! <= start && item.evidenceEnd! >= end && item.id === activeId,
          );
          const match = activeEvidence ?? evidence.find(
            (item) => item.evidenceStart! <= start && item.evidenceEnd! >= end,
          );
          if (!match) return <span key={`${start}-${end}`}>{request.slice(start, end)}</span>;
          const isEvidenceStart = start === match.evidenceStart;
          return (
            <mark
              key={`${start}-${end}`}
              id={isEvidenceStart ? `evidence-${match.id}` : undefined}
              tabIndex={isEvidenceStart ? -1 : undefined}
              aria-label={isEvidenceStart ? `Source evidence: ${match.evidence}` : undefined}
              className={`evidence-mark ${match.status} ${match.id === activeId ? "selected" : ""}`}
            >
              {request.slice(start, end)}
            </mark>
          );
        })}
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {activeRequirement
          ? `Evidence selected for ${categoryLabel(activeRequirement.category)}: ${activeRequirement.evidence}`
          : ""}
      </span>
    </div>
  );
}

function RequirementCard({
  requirement,
  active,
  onEdit,
  onStatusChange,
  onShowEvidence,
}: {
  requirement: Requirement;
  active: boolean;
  onEdit: (item: string) => void;
  onStatusChange: (status: RequirementStatus) => void;
  onShowEvidence: () => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  return (
    <article className={`requirement-card ${active ? "selected" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="section-label">{categoryLabel(requirement.category)}</span>
          {requirement.editedByUser && <span className="edited-by-you">Edited by you</span>}
        </div>
        <label className="status-control no-print">
          <span className="sr-only">Status for {categoryLabel(requirement.category)}</span>
          <select
            className={`status-badge ${requirement.status}`}
            value={requirement.status}
            onChange={(event) => {
              const status = event.target.value;
              if (status === "confirmed" || status === "unclear" || status === "missing") {
                onStatusChange(status);
              }
            }}
          >
            <option value="confirmed" disabled={requirement.item === "Not specified"}>Confirmed</option>
            <option value="unclear">Unclear</option>
            <option value="missing">Missing</option>
          </select>
        </label>
      </div>
      {isEditing ? (
        <label className="mt-2 block">
          <span className="sr-only">Edit {categoryLabel(requirement.category)} requirement</span>
          <textarea
            autoFocus
            className="requirement-edit"
            value={requirement.item}
            rows={2}
            onChange={(event) => onEdit(event.target.value)}
            onBlur={() => setIsEditing(false)}
          />
        </label>
      ) : (
        <button
          className="requirement-item"
          onClick={onShowEvidence}
          disabled={!requirement.evidence}
          title={requirement.evidence ? "Show supporting quote in original request" : "No source text to highlight"}
        >
          {requirement.item}
        </button>
      )}
      <p className="requirement-explanation">{requirement.explanation}</p>
      {requirement.evidence ? (
        <button className="evidence-quote" onClick={onShowEvidence}>
          <span aria-hidden="true">“</span>{requirement.evidence}<span aria-hidden="true">”</span>
        </button>
      ) : (
        <p className="no-evidence">No usable source text in the original request.</p>
      )}
      <button className="edit-requirement no-print" onClick={() => setIsEditing((value) => !value)}>
        <Pencil size={12} /> {isEditing ? "Close" : "Edit"}
      </button>
    </article>
  );
}
