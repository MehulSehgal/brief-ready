import { Copy, Trash2 } from "lucide-react";
import { categories, type FollowUpQuestion, type QuestionPriority } from "../types.ts";

interface QuestionsPanelProps {
  questions: FollowUpQuestion[];
  onChange: (questions: FollowUpQuestion[]) => void;
  onCopy: () => void;
  onCopyAsMessage: () => void;
}

const priorities: QuestionPriority[] = ["high", "medium", "low"];

export default function QuestionsPanel({
  questions,
  onChange,
  onCopy,
  onCopyAsMessage,
}: QuestionsPanelProps) {
  function updateQuestion(id: string, changes: Partial<FollowUpQuestion>) {
    onChange(questions.map((question) =>
      question.id === id ? { ...question, ...changes, editedByUser: true } : question,
    ));
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-xs text-slate-500">
          {questions.length
            ? "Edit questions and priorities, or add your own before you send anything."
            : "No follow-up questions were suggested. Add any you still need to ask."}
        </p>
        <div className="flex items-center gap-3">
          <button
            className="subtle-action"
            onClick={onCopy}
            disabled={!questions.some((question) => question.text.trim())}
          >
            <Copy size={14} /> Copy all
          </button>
          <button
            className="subtle-action"
            onClick={onCopyAsMessage}
            disabled={!questions.some((question) => question.text.trim())}
          >
            <Copy size={14} /> Copy as message
          </button>
        </div>
      </div>
      <div className="grid gap-2">
        {questions.map((question, index) => (
          <div className="question-editor" key={question.id}>
            <span className="question-index">{String(index + 1).padStart(2, "0")}</span>
            <label className="question-text-control min-w-0 flex-1">
              <span className="sr-only">Question {index + 1}</span>
              <input
                className="question-input"
                value={question.text}
                placeholder="Write a question for your client…"
                onChange={(event) => updateQuestion(question.id, { text: event.target.value })}
              />
            </label>
            <label className="question-priority-control">
              <span className="sr-only">Priority</span>
              <select
                className={`priority-select ${question.priority}`}
                value={question.priority}
                onChange={(event) => updateQuestion(question.id, { priority: event.target.value as QuestionPriority })}
              >
                {priorities.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
              </select>
            </label>
            <label className="question-category-control hidden sm:block">
              <span className="sr-only">Related category</span>
              <select
                className="category-select"
                value={question.relatedCategory}
                onChange={(event) => updateQuestion(question.id, { relatedCategory: event.target.value as FollowUpQuestion["relatedCategory"] })}
              >
                {categories.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
              </select>
            </label>
            <button
              className="remove-question"
              aria-label={`Delete question ${index + 1}`}
              title="Delete question"
              onClick={() => onChange(questions.filter((item) => item.id !== question.id))}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
