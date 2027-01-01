import { ArrowRight, Check, CircleAlert, LoaderCircle, RotateCcw, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { MAX_REQUEST_LENGTH } from "../types.ts";

interface RequestPageProps {
  requestText: string;
  error: string | null;
  isLoading: boolean;
  onChange: (value: string) => void;
  onClear: () => void;
  onLoadExample: () => void;
  onAnalyze: () => void;
}

export default function RequestPage({
  requestText,
  error,
  isLoading,
  onChange,
  onClear,
  onLoadExample,
  onAnalyze,
}: RequestPageProps) {
  return (
    <main className="request-page">
      <div className="mx-auto max-w-5xl px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
        <div className="mb-8">
          <p className="eyebrow"><span className="eyebrow-dash" /> STEP 01 <span className="text-slate-300">/</span> START WITH THE MESSAGE</p>
          <h1 className="page-title">Let’s understand your<br className="hidden sm:block" /> client’s <em>request.</em></h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
            Paste the message as it arrived. BriefReady will help you find what's clear, what needs a follow-up, and what isn't there yet.
          </p>
        </div>

        <section className="input-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-2.5">
              <span className="message-icon"><Sparkles size={16} /></span>
              <div><h2 className="text-sm font-bold">Original client message</h2><p className="m-0 text-xs text-slate-500">Keep it word for word. You can still edit the brief later.</p></div>
            </div>
            <button className="subtle-action" onClick={onLoadExample} disabled={isLoading}>
              <RotateCcw size={14} /> Load example
            </button>
          </div>

          <label htmlFor="request-text" className="sr-only">Paste the client's request</label>
          <textarea
            id="request-text"
            className="request-textarea"
            value={requestText}
            maxLength={MAX_REQUEST_LENGTH}
            rows={9}
            placeholder="“Can you make it modern? Quickly?”"
            onChange={(event) => onChange(event.target.value)}
            disabled={isLoading}
          />
          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <button className="subtle-action text-slate-500" onClick={onClear} disabled={isLoading || !requestText}>
              <Trash2 size={13} /> Clear
            </button>
            <span aria-live="polite">{requestText.length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}</span>
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <CircleAlert size={17} className="mt-0.5 shrink-0" /><div><strong>We couldn’t finish that analysis.</strong><p>{error}</p></div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-xs leading-5 text-slate-500">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-green-700" />
              <p className="m-0 max-w-md">Your text is sent to Google Gemini for one analysis. BriefReady doesn’t store it. Please remove confidential details first.</p>
            </div>
            <button className="primary-button justify-center" onClick={onAnalyze} disabled={isLoading || !requestText.trim()}>
              {isLoading ? <><LoaderCircle size={16} className="animate-spin" /> Analysing…</> : <>Analyse request <ArrowRight size={16} /></>}
            </button>
          </div>
        </section>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Check size={14} className="text-green-700" /> One analysis request. No accounts, database, or automatic client messages.
        </div>
      </div>
    </main>
  );
}
