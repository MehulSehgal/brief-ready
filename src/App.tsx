import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import AnalysisDashboard from "./components/AnalysisDashboard.tsx";
import LandingPage from "./components/LandingPage.tsx";
import RequestPage from "./components/RequestPage.tsx";
import { analyzeRequest } from "./lib/server/analyzeRequest.ts";
import { createBrief, syncBriefWithAnalysis } from "./lib/brief.ts";
import { sortQuestionsByPriority } from "./lib/questions.ts";
import { mergeReplyAnalysis } from "./lib/replies.ts";
import { validateConfirmedEvidence } from "./lib/requirements.ts";
import {
  categoryLabel,
  type AnalysisChange,
  type AnalysisResult,
  type FollowUpQuestion,
  type ProjectBrief,
} from "./types.ts";
import type { SavedBrief } from "./lib/history.ts";

type Page = "home" | "request" | "analysis";

const exampleRequest =
  "Build a modern website quickly. We need a contact form and a gallery. I will send the photos.";

function makeQuestions(analysis: AnalysisResult): FollowUpQuestion[] {
  return analysis.requirements
    .filter((requirement) => requirement.status !== "confirmed")
    .map((requirement, index) => {
      const suggested = analysis.questions.find(
        (question) => question.relatedCategory === requirement.category,
      );
      return {
        id: `question-${Date.now()}-${index}`,
        text: suggested?.text ??
          `Could you confirm the ${categoryLabel(requirement.category).toLowerCase()} details?`,
        priority: suggested?.priority ?? "high",
        relatedCategory: requirement.category,
      };
    });
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [requestText, setRequestText] = useState("");
  const [clientMessages, setClientMessages] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [analysisChanges, setAnalysisChanges] = useState<AnalysisChange[]>([]);
  const [questions, setQuestions] = useState<FollowUpQuestion[]>([]);
  const [brief, setBrief] = useState<ProjectBrief | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function runAnalysis() {
    if (!requestText.trim()) {
      setError("Paste a client request before analyzing it.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const result = validateConfirmedEvidence(analyzeRequest(requestText), requestText);
      const nextQuestions = makeQuestions(result);
      setClientMessages([requestText]);
      setAnalysis(result);
      setAnalysisChanges([]);
      setQuestions(nextQuestions);
      setBrief(createBrief(result, nextQuestions));
      setPage("analysis");
    } catch (analysisError) {
      setError(
        analysisError instanceof Error
          ? analysisError.message
          : "We couldn't analyze that request. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function addClientReply(reply: string) {
    if (!analysis || !clientMessages.length) {
      throw new Error("Start an analysis before adding a client reply.");
    }
    const cleanedReply = reply.trim();
    if (!cleanedReply) throw new Error("Paste the client's reply before re-analysing.");

    const previousSource = clientMessages.join("\n\n");
    const nextMessages = [...clientMessages, cleanedReply];
    const sourceText = nextMessages.join("\n\n");
    const completeAnalysis = analyzeRequest(sourceText);
    const replyAnalysis = analyzeRequest(cleanedReply);
    const { analysis: nextAnalysis, changes } = mergeReplyAnalysis(
      analysis,
      completeAnalysis,
      replyAnalysis,
      sourceText,
      previousSource.length + 2,
    );
    const generatedQuestions = makeQuestions(nextAnalysis);
    const editedQuestions = questions.filter((question) => question.editedByUser);
    const editedCategories = new Set(editedQuestions.map((question) => question.relatedCategory));
    const nextQuestions = sortQuestionsByPriority([
      ...generatedQuestions.filter((question) => !editedCategories.has(question.relatedCategory)),
      ...editedQuestions,
    ]);

    setClientMessages(nextMessages);
    setAnalysis(nextAnalysis);
    setAnalysisChanges(changes);
    setQuestions(nextQuestions);
    setBrief((current) =>
      current
        ? syncBriefWithAnalysis(current, analysis, nextAnalysis, questions, nextQuestions)
        : createBrief(nextAnalysis, nextQuestions),
    );
  }

  function openSavedBrief(saved: SavedBrief) {
    const sourceText = saved.messages.join("\n\n");
    const checkedAnalysis = validateConfirmedEvidence(saved.analysis, sourceText);
    setClientMessages(saved.messages);
    setRequestText(saved.messages[0]);
    setAnalysis(checkedAnalysis);
    setAnalysisChanges(saved.changes);
    setQuestions(saved.questions);
    setBrief(syncBriefWithAnalysis(
      saved.brief,
      saved.analysis,
      checkedAnalysis,
      saved.questions,
    ));
    setError(null);
    setPage("analysis");
  }

  function startNewAnalysis() {
    setRequestText("");
    setClientMessages([]);
    setAnalysis(null);
    setAnalysisChanges([]);
    setQuestions([]);
    setBrief(null);
    setError(null);
    setPage("request");
  }

  function updateQuestions(nextQuestions: FollowUpQuestion[]) {
    const sortedQuestions = sortQuestionsByPriority(nextQuestions);
    setQuestions(sortedQuestions);
    const questionLines = sortedQuestions
      .map((question) => question.text.trim())
      .filter(Boolean)
      .map((text, index) => `${index + 1}. ${text}`);
    setBrief((current) =>
      current
        ? {
            ...current,
            questions: questionLines.join("\n") || "No open questions.",
          }
        : current,
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="app-header no-print">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <button className="brand" onClick={() => setPage("home")} aria-label="BriefReady home">
            <span className="brand-symbol" aria-hidden="true"><i /><i /><i /></span>
            <span>Brief<span className="text-coral">Ready</span></span>
            <span className="brand-beta">BETA</span>
          </button>
          {page === "home" ? (
            <nav className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
              <a href="#how-it-works" className="nav-link">How it works</a>
              <a href="#features" className="nav-link">Features</a>
              <a href="#about" className="nav-link">About</a>
            </nav>
          ) : (
            <button className="quiet-button hidden sm:inline-flex" onClick={() => setPage("home")}>
              <ArrowLeft size={15} /> Back to home
            </button>
          )}
          {page === "analysis" ? (
            <button className="top-cta" onClick={startNewAnalysis}>New analysis <ArrowRight size={15} /></button>
          ) : (
            <button className="top-cta" onClick={() => { setError(null); setPage("request"); }}>
              Analyse request <ArrowRight size={15} />
            </button>
          )}
        </div>
      </header>

      {page === "home" && (
        <LandingPage onStart={() => { setError(null); setPage("request"); }} />
      )}
      {page === "request" && (
        <RequestPage
          requestText={requestText}
          error={error}
          isLoading={isLoading}
          onChange={setRequestText}
          onClear={() => { setRequestText(""); setError(null); }}
          onLoadExample={() => { setRequestText(exampleRequest); setError(null); }}
          onAnalyze={runAnalysis}
        />
      )}
      {page === "analysis" && analysis && brief && (
        <AnalysisDashboard
          originalRequest={clientMessages.join("\n\n")}
          clientMessages={clientMessages}
          analysis={analysis}
          onAnalysisChange={setAnalysis}
          changes={analysisChanges}
          onClientReply={addClientReply}
          questions={questions}
          onQuestionsChange={updateQuestions}
          brief={brief}
          onBriefChange={setBrief}
          onOpenSavedBrief={openSavedBrief}
          onNewAnalysis={startNewAnalysis}
        />
      )}

      {page === "home" && (
        <footer id="about" className="app-footer no-print">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <button className="brand text-sm" onClick={() => setPage("home")}>
              <span className="brand-symbol small" aria-hidden="true"><i /><i /><i /></span>
              <span>Brief<span className="text-coral">Ready</span></span>
            </button>
            <p className="mb-0 text-xs text-slate-500">Clarity before creativity. Made for the people who make things.</p>
            <span className="section-label">A CHILLVIBES PROJECT</span>
          </div>
        </footer>
      )}
    </div>
  );
}
