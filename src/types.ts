export const MAX_REQUEST_LENGTH = 10_000;

export const categories = [
  { id: "pages", label: "Pages", question: "Which pages should the website include?" },
  { id: "features", label: "Features", question: "Which features are essential for the first version?" },
  { id: "content", label: "Content", question: "Who will supply the final text, images, and other content?" },
  { id: "design", label: "Design", question: "What visual references, colors, or examples should guide the design?" },
  { id: "deadline", label: "Deadline", question: "What exact date should the first version be ready by?" },
  { id: "budget", label: "Budget", question: "What budget range should this fit?" },
  { id: "responsibilities", label: "Responsibilities", question: "Who will provide each asset and approve the work?" },
  { id: "definition_of_done", label: "Definition of done", question: "What must be true for you to consider the project complete?" },
] as const;

export type Category = (typeof categories)[number]["id"];
export type RequirementStatus = "confirmed" | "unclear" | "missing";
export type QuestionPriority = "high" | "medium" | "low";
export type RequirementFilter = "all" | RequirementStatus;

export interface Requirement {
  id: string;
  category: Category;
  item: string;
  status: RequirementStatus;
  evidence: string;
  evidenceStart: number | null;
  evidenceEnd: number | null;
  explanation: string;
  conflict?: boolean;
  editedByUser?: boolean;
}

export interface FollowUpQuestion {
  id: string;
  text: string;
  priority: QuestionPriority;
  relatedCategory: Category;
  editedByUser?: boolean;
}

export interface AnalysisChange {
  category: Category;
  before: string;
  after: string;
}

export interface AnalysisResult {
  summary: string;
  requirements: Requirement[];
  questions: FollowUpQuestion[];
}

export interface ProjectBrief {
  overview: string;
  confirmed: string;
  unclear: string;
  missing: string;
  responsibilities: string;
  questions: string;
  definitionOfDone: string;
}

export function categoryLabel(category: Category): string {
  return categories.find((item) => item.id === category)?.label ?? category;
}
