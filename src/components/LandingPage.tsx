import {
  ArrowRight,
  Check,
  CircleHelp,
  ClipboardCheck,
  FileQuestion,
  MessageCircleQuestion,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";

interface LandingPageProps {
  onStart: () => void;
}

export default function LandingPage({ onStart }: LandingPageProps) {
  return (
    <main>
      <section className="hero-section">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 lg:grid-cols-[1fr_0.94fr] lg:px-8 lg:pb-28 lg:pt-20">
          <div className="relative z-10">
            <p className="eyebrow"><span className="eyebrow-dash" /> CLARITY BEFORE CREATIVITY</p>
            <h1 className="hero-title">
              Don’t build on assumptions.<br className="hidden lg:block" /> Build on <em>clarity.</em>
            </h1>
            <p className="hero-copy">
              Turn unclear client messages into structured project briefs—before the
              first line of code, the first sketch, or the first surprise.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="primary-button" onClick={onStart}>
                Analyse a request <ArrowRight size={17} />
              </button>
              <a className="secondary-button" href="#how-it-works">
                See how it works <span aria-hidden="true">↓</span>
              </a>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-green-700" /> Every fact needs a quote</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-green-700" /> You review before you send</span>
            </div>
          </div>

          <div className="hero-preview-wrap">
            <div className="preview-orbit orbit-one" />
            <div className="preview-orbit orbit-two" />
            <div className="preview-card">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="section-label text-coral">A QUICK PREVIEW</span>
                  <h2 className="mt-1 text-base font-bold">A better first conversation</h2>
                </div>
                <span className="preview-icon"><Sparkles size={17} /></span>
              </div>
              <div className="preview-request">
                <span className="section-label">CLIENT MESSAGE</span>
                <p>“Build a <mark className="mark-unclear">modern</mark> website <mark className="mark-unclear">quickly</mark>. We need a <mark className="mark-confirmed">contact form</mark> and a <mark className="mark-confirmed">gallery</mark>.”</p>
              </div>
              <div className="preview-list">
                <PreviewRow icon={<Check size={14} />} label="Features" value="Contact form, gallery" status="confirmed" />
                <PreviewRow icon={<CircleHelp size={14} />} label="Design" value="To confirm: “modern”" status="unclear" />
                <PreviewRow icon={<FileQuestion size={14} />} label="Pages" value="Not stated in the request" status="missing" />
              </div>
              <div className="preview-foot"><span className="preview-progress"><i /></span> <span>Evidence-backed, not assumption-backed.</span></div>
            </div>
            <div className="floating-note"><span><ClipboardCheck size={15} /></span> Quote checked against the original</div>
          </div>
        </div>
      </section>

      <section className="feature-section" id="features">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
          <div className="section-intro">
            <p className="eyebrow justify-center"><span className="eyebrow-dash" /> MADE FOR THE MESSY MIDDLE</p>
            <h2>From “quickly?” to <em>clear next steps.</em></h2>
            <p>One short request becomes the start of a much better project conversation.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <FeatureCard
              icon={<FileQuestion size={19} />}
              number="01"
              title="Understand the ask"
              body="Pull out pages, features, content, dates, budget, and who owns each next step."
            />
            <FeatureCard
              icon={<ClipboardCheck size={19} />}
              number="02"
              title="See what's missing"
              body="Separate clear facts from vague words, conflicting details, and unanswered questions."
            />
            <FeatureCard
              icon={<MessageCircleQuestion size={19} />}
              number="03"
              title="Ask before you build"
              body="Get a short, prioritized list of questions and an editable brief you can review."
            />
          </div>
        </div>
      </section>

      <section className="steps-section" id="how-it-works">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[0.7fr_1.3fr] lg:px-8 lg:py-24">
          <div>
            <p className="eyebrow"><span className="eyebrow-dash" /> A SMALL STEP, A BETTER START</p>
            <h2 className="section-title">Five minutes now.<br /><em>Fewer surprises later.</em></h2>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-600">BriefReady is a conversation starter, not a replacement for your judgment. You edit, review, and send every word yourself.</p>
            <button className="secondary-button mt-6" onClick={onStart}>Try BriefReady <ArrowRight size={15} /></button>
          </div>
          <div className="steps-list">
            {[
              ["01", "Paste", "Keep the original request in the client's words."],
              ["02", "Analyse", "A private, rule-based check extracts a concise first draft."],
              ["03", "Review", "Every confirmed point needs a matching quote."],
              ["04", "Ask", "Sort the important questions before work begins."],
              ["05", "Create your brief", "Edit, copy, or print a brief you can stand behind."],
            ].map(([number, title, body]) => (
              <div className="step-row" key={number}>
                <span className="step-number">{number}</span>
                <span className="step-connector" />
                <div><h3>{title}</h3><p>{body}</p></div>
                <ArrowRight size={15} className="ml-auto text-coral/80" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="privacy-section">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
          <ShieldCheck size={21} className="shrink-0 text-green-700" />
          <p className="m-0 text-xs leading-6 text-slate-600">
            <strong className="text-ink">A note on privacy:</strong> Your messages are analyzed in this browser with built-in rules. They are not sent to a server or AI/search provider. BriefReady saves a brief here only when you click Save.
          </p>
        </div>
      </section>
    </main>
  );
}

function PreviewRow({
  icon,
  label,
  value,
  status,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  status: string;
}) {
  return (
    <div className={`preview-row ${status}`}>
      <span className="preview-row-icon">{icon}</span>
      <span className="preview-row-label">{label}</span>
      <span className="preview-row-value">{value}</span>
    </div>
  );
}

function FeatureCard({
  icon,
  number,
  title,
  body,
}: {
  icon: ReactNode;
  number: string;
  title: string;
  body: string;
}) {
  return (
    <article className="feature-card">
      <div className="flex items-start justify-between">
        <span className="feature-icon">{icon}</span>
        <span className="section-label">{number}</span>
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
    </article>
  );
}
