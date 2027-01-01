import {
  MAX_REQUEST_LENGTH,
  categories,
  type AnalysisResult,
  type Category,
  type FollowUpQuestion,
  type Requirement,
  type RequirementStatus,
} from "../../types.ts";

interface TextMatch {
  text: string;
  start: number;
  end: number;
}

const vagueStyle = [
  "modern", "contemporary", "sleek", "clean", "simple", "minimal",
  "beautiful", "premium", "professional", "user-friendly", "on-brand", "cool",
];
const vagueTiming = [
  "as soon as possible", "at the earliest", "right away", "next week", "next month",
  "this week", "this month", "end of month", "within a week", "in two weeks",
  "when possible", "quickly", "soon", "asap", "urgent",
];
const featureTerms = [
  "contact form", "gallery", "booking", "checkout", "shopping cart", "cart",
  "product reviews", "reviews", "search", "blog", "newsletter", "social login",
  "login", "sign-up", "dashboard", "map", "calendar", "payment", "file upload",
  "live chat", "notifications", "subscription", "filters",
];
const contentTerms = [
  "product descriptions", "product images", "video clips", "brand guidelines",
  "brand assets", "illustrations", "documents", "copywriting", "translations",
  "photos", "images", "videos", "video", "copy", "text", "logo", "fonts",
  "icons", "audio",
];
const pageTerms = [
  "home", "landing", "about", "contact", "services", "pricing", "faq", "portfolio", "shop",
];
const priorityByCategory = {
  pages: "high",
  features: "high",
  content: "medium",
  design: "low",
  deadline: "high",
  budget: "medium",
  responsibilities: "medium",
  definition_of_done: "low",
} as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMatches(text: string, pattern: RegExp, offset = 0): TextMatch[] {
  const globalPattern = new RegExp(pattern.source, `${pattern.flags.replaceAll("g", "")}g`);
  return [...text.matchAll(globalPattern)].map((match) => {
    const start = offset + (match.index ?? 0);
    return { text: match[0], start, end: start + match[0].length };
  });
}

function matchTerms(text: string, terms: string[], offset = 0): TextMatch[] {
  const pattern = new RegExp(`\\b(?:${terms.map(escapeRegExp).join("|")})\\b`, "gi");
  return findMatches(text, pattern, offset);
}

function firstMatch(text: string, patterns: RegExp[]): TextMatch | null {
  for (const pattern of patterns) {
    const match = findMatches(text, pattern)[0];
    if (match) return match;
  }
  return null;
}

function snippet(text: string, match: TextMatch): TextMatch {
  const boundaries = ".!?\n";
  let start = 0;
  for (const boundary of boundaries) {
    start = Math.max(start, text.lastIndexOf(boundary, match.start - 1) + 1);
  }
  const nextBoundaries = [...boundaries]
    .map((boundary) => text.indexOf(boundary, match.end))
    .filter((index) => index >= 0);
  let end = nextBoundaries.length
    ? Math.min(...nextBoundaries) + 1
    : text.length;
  while (start < end && /\s/.test(text[start])) start += 1;
  while (end > start && /\s/.test(text[end - 1])) end -= 1;
  return { text: text.slice(start, end), start, end };
}

function uniqueTerms(matches: TextMatch[]): string[] {
  const seen = new Set<string>();
  return matches
    .map((match) => match.text)
    .filter((term) => {
      const normalized = term.toLowerCase();
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
}

function createRequirement(
  category: Category,
  status: RequirementStatus,
  item: string,
  explanation: string,
  requestText: string,
  evidenceMatch?: TextMatch,
): Requirement {
  const evidence = evidenceMatch ? snippet(requestText, evidenceMatch) : null;
  return {
    id: `requirement-${category}`,
    category,
    item,
    status,
    evidence: evidence?.text ?? "",
    evidenceStart: evidence?.start ?? null,
    evidenceEnd: evidence?.end ?? null,
    explanation,
  };
}

function classifyPages(text: string): Requirement {
  const namedPages = matchTerms(text, pageTerms).filter((match) =>
    /^\s+pages?\b/i.test(text.slice(match.end)),
  );
  const pageListPattern = /\bpages?\s*(?:list\s*)?(?::|include(?:s)?|are)\s*([^.!?\n]+)/gi;
  for (const pageList of text.matchAll(pageListPattern)) {
    const value = pageList[1];
    const listStart = (pageList.index ?? 0) + pageList[0].indexOf(value);
    namedPages.push(
      ...matchTerms(value, pageTerms, listStart).filter(
        (match) =>
          !(
            match.text.toLowerCase() === "contact" &&
            /^\s+form\b/i.test(text.slice(match.end))
          ),
      ),
    );
  }
  namedPages.sort((left, right) => left.start - right.start);
  if (namedPages.length) {
    const evidence = snippet(text, namedPages[0]);
    const names = uniqueTerms(
      namedPages.filter((match) => match.start >= evidence.start && match.end <= evidence.end),
    );
    return createRequirement(
      "pages",
      "confirmed",
      names.join(", "),
      "These page names are explicitly stated in the request.",
      text,
      namedPages[0],
    );
  }
  return createRequirement("pages", "missing", "Not specified", "No pages were named.", text);
}

function classifyFeatures(text: string): Requirement {
  const matches = matchTerms(text, featureTerms);
  if (!matches.length) {
    return createRequirement("features", "missing", "Not specified", "No specific features were named.", text);
  }
  const firstSentence = snippet(text, matches[0]);
  const sentenceMatches = matches.filter(
    (match) => match.start >= firstSentence.start && match.end <= firstSentence.end,
  );
  const values = sentenceMatches.map((match) => {
    const prefix = text.slice(firstSentence.start, match.start);
    const suffix = text.slice(match.end, firstSentence.end);
    const excluded =
      /(?:\bno(?:\s+\w+){0,2}\s+|\b(?:don't|do not|won't|will not)\s+(?:need|include|want)\s+(?:a\s+|an\s+|the\s+)?|\bwithout\s+(?:a\s+|an\s+|the\s+)?|\b(?:exclude|excluding|omit|omitting)\s+(?:a\s+|an\s+|the\s+)?|\bnot\s+(?:include|want)\s+(?:a\s+|an\s+|the\s+)?)$/i.test(prefix) ||
      /^\s*(?:(?:is|are)\s+)?(?:not needed|not required|excluded|out of scope)\b/i.test(suffix);
    return excluded ? `${match.text} (not needed)` : match.text;
  });
  return createRequirement(
    "features",
    "confirmed",
    values.filter(
      (value, index) =>
        values.findIndex((item) => item.toLowerCase() === value.toLowerCase()) === index,
    ).join(", "),
    "Explicit inclusions and exclusions are preserved from the request.",
    text,
    matches[0],
  );
}

function classifyContent(text: string): Requirement {
  const matches = matchTerms(text, contentTerms);
  if (matches.length) {
    const quote = snippet(text, matches[0]);
    const inSentence = matches.filter((match) => match.start >= quote.start && match.end <= quote.end);
    return createRequirement(
      "content",
      "confirmed",
      uniqueTerms(inSentence).join(", "),
      "These content or asset types are explicitly mentioned.",
      text,
      matches[0],
    );
  }
  const generic = firstMatch(text, [/\bcontent\b/i, /\bassets\b/i]);
  if (generic) {
    return createRequirement(
      "content",
      "unclear",
      `To be confirmed: ${generic.text}`,
      "The request mentions content or assets without specifying what is needed.",
      text,
      generic,
    );
  }
  return createRequirement("content", "missing", "Not specified", "Content and assets were not discussed.", text);
}

function classifyDesign(text: string): Requirement {
  const vague = matchTerms(text, vagueStyle);
  if (vague.length) {
    return createRequirement(
      "design",
      "unclear",
      `To be confirmed: ${uniqueTerms(vague).join(", ")}`,
      "These style words can mean different things to different people.",
      text,
      vague[0],
    );
  }
  const concrete = firstMatch(text, [
    /\b(?:blue|red|green|yellow|black|white|purple|orange|pink)\s+(?:and\s+\w+\s+)?(?:color|colou?r|palette|background|theme)\b/i,
    /\b(?:color|colour|palette|theme)\s*[:=]\s*[^,.!?\n]+/i,
  ]);
  if (concrete) {
    return createRequirement("design", "confirmed", concrete.text, "A concrete visual direction is specified.", text, concrete);
  }
  return createRequirement("design", "missing", "Not specified", "No visual direction was given.", text);
}

function validCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function hasValidCalendarDate(value: string): boolean {
  const iso = value.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) {
    return validCalendarDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const monthNames = [
    "january", "february", "march", "april", "may", "june", "july",
    "august", "september", "october", "november", "december",
  ];
  const named = value.match(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:,?\s+(\d{4}))?\b/i,
  );
  if (named) {
    const month = monthNames.indexOf(named[1].toLowerCase()) + 1;
    return validCalendarDate(Number(named[3] ?? 2000), month, Number(named[2]));
  }

  const numeric = value.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (numeric) {
    const year = Number(numeric[3] ?? 2000);
    const normalizedYear = year < 100 ? year + 2000 : year;
    const firstOrder = validCalendarDate(normalizedYear, Number(numeric[1]), Number(numeric[2]));
    const secondOrder = validCalendarDate(normalizedYear, Number(numeric[2]), Number(numeric[1]));
    return firstOrder || secondOrder;
  }

  return true;
}

function classifyDeadline(text: string): Requirement {
  const vague = matchTerms(text, vagueTiming);
  if (vague.length) {
    return createRequirement(
      "deadline",
      "unclear",
      `To be confirmed: ${uniqueTerms(vague).join(", ")}`,
      "The timing is vague; ask for an exact date.",
      text,
      vague[0],
    );
  }
  const precise = firstMatch(text, [
    /\b(?:by|before|due(?:\s+on)?|deadline(?:\s+is)?|deliver(?:y)?\s+on)\s+(?:(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b|\d{4}-\d{1,2}-\d{1,2}\b|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,?\s+\d{4})?\b|\d+\s+(?:days?|weeks?)\b)/i,
    /\b(?:deadline|due date|delivery date)\s*[:=]\s*[^,.!?\n]+/i,
  ]);
  if (precise) {
    if (!hasValidCalendarDate(precise.text)) {
      return createRequirement(
        "deadline",
        "unclear",
        `To be confirmed: ${precise.text}`,
        "This date does not appear on the calendar; confirm the intended deadline.",
        text,
        precise,
      );
    }
    return createRequirement("deadline", "confirmed", precise.text, "A specific delivery time is stated.", text, precise);
  }
  return createRequirement("deadline", "missing", "Not specified", "No delivery date was given.", text);
}

function budgetIsApproximate(text: string, amount: TextMatch): boolean {
  const sentence = snippet(text, amount);
  const surroundingText =
    `${text.slice(sentence.start, amount.start)} ${text.slice(amount.end, sentence.end)}`;
  return /\b(?:about|around|approx(?:imately)?|roughly|maybe|up to|at least|no more than|not exceed|maximum|minimum|starting at|less than|more than|or less|or more)\b/i.test(
    surroundingText,
  );
}

function classifyBudget(text: string): Requirement {
  const range = firstMatch(text, [
    /\b(?:(?:between|from)\s+)?(?:[$€£₹]\s*)?\d[\d,]*(?:\.\d{1,2})?\s?[kKmM]?\s*(?:to|through|and|[-–—])\s*(?:[$€£₹]\s*)?\d[\d,]*(?:\.\d{1,2})?\s?[kKmM]?\b/i,
  ]);
  if (range) {
    const sentence = snippet(text, range);
    const hasBudgetContext = /\b(?:budget|price|cost|spend)\b/i.test(
      text.slice(sentence.start, sentence.end),
    );
    const hasCurrency = /[$€£₹]|\b(?:USD|EUR|GBP|INR|dollars?|rupees?)\b/i.test(range.text);
    if (hasBudgetContext || hasCurrency) {
      const approximate = budgetIsApproximate(text, range);
      return createRequirement(
        "budget",
        approximate ? "unclear" : "confirmed",
        `${approximate ? "To be confirmed: " : ""}${range.text.trim()}`,
        approximate
          ? "This is an approximate or bounded range; confirm the agreed budget."
          : "A budget range is stated.",
        text,
        range,
      );
    }
  }

  const amount = firstMatch(text, [
    /[$€£₹]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?/i,
    /\b\d[\d,]*(?:\.\d{1,2})?\s?(?:USD|EUR|GBP|INR|dollars?|rupees?)\b/i,
  ]);
  if (amount) {
    const approximate = budgetIsApproximate(text, amount);
    return createRequirement(
      "budget",
      approximate ? "unclear" : "confirmed",
      `${approximate ? "To be confirmed: " : ""}${amount.text}`,
      approximate ? "The budget is approximate; confirm the exact range." : "A budget amount is stated.",
      text,
      amount,
    );
  }
  const mention = firstMatch(text, [/\bbudget\b/i]);
  if (mention) {
    return createRequirement("budget", "unclear", "To be confirmed: amount not stated", "A budget is mentioned but no amount is given.", text, mention);
  }
  return createRequirement("budget", "missing", "Not specified", "No budget was discussed.", text);
}

function classifyResponsibilities(text: string): Requirement {
  const assignment = firstMatch(text, [
    /\b(?:i|we|client|you)\s+(?:will|can|should|must)\s+(?:send|provide|supply|write|create|handle|deliver|approve|review)\b[^.!?\n]*/i,
    /\b(?:i'?ll|we'?ll|you'?ll)\s+(?:send|provide|supply|write|create|handle|deliver|approve|review)\b[^.!?\n]*/i,
    /\b(?:the\s+)?(?:client|i|we|you|designer|developer|agency|team)\s+(?:is|are)\s+responsible\s+for\b[^.!?\n]*/i,
    /\b(?:the\s+)?(?:client|i|we|you|designer|developer|agency|team)\s+(?:provides?|supplies?|writes?|creates?|handles?|delivers?|approves?|reviews?)\b[^.!?\n]*/i,
    /\b[^.!?\n]+\s+(?:is|are)\s+(?:provided|supplied|written|created|handled|delivered|approved|reviewed)\s+by\s+(?:the\s+)?(?:client|us|me|our team)\b/i,
  ]);
  if (assignment) {
    return createRequirement("responsibilities", "confirmed", assignment.text.trim(), "The request assigns a client or project responsibility.", text, assignment);
  }
  const mention = firstMatch(text, [
    /\b(?:responsibilit(?:y|ies)|client will|we will|i will|client provides?|client supplies?)\b/i,
  ]);
  if (mention) {
    return createRequirement("responsibilities", "unclear", "To be confirmed: who supplies what", "Responsibilities are mentioned but not assigned clearly.", text, mention);
  }
  return createRequirement("responsibilities", "missing", "Not specified", "No responsibilities were assigned.", text);
}

function classifyDefinitionOfDone(text: string): Requirement {
  const criterion = firstMatch(text, [
    /\b(?:acceptance criteria|success criteria|definition of done)\s*[:=]\s*[^.!?\n]+/i,
    /\b(?:done|complete|completed|finished)\s+(?:when|once|if)\b[^.!?\n]*/i,
    /\b(?:success|completion)\s+(?:means|looks like)\b[^.!?\n]*/i,
    /\b(?:must|required to|needs to)\s+(?:pass|meet|satisfy|include|work)\b[^.!?\n]*/i,
    /\b(?:passes? (?:the )?tests?|meets? (?:all )?(?:requirements|acceptance criteria)|sign[- ]off|accepted by)\b[^.!?\n]*/i,
  ]);
  if (criterion) {
    return createRequirement("definition_of_done", "confirmed", criterion.text.trim(), "A completion or acceptance condition is stated.", text, criterion);
  }
  return createRequirement("definition_of_done", "missing", "Not specified", "No completion criteria were described.", text);
}

const classifiers: Record<Category, (text: string) => Requirement> = {
  pages: classifyPages,
  features: classifyFeatures,
  content: classifyContent,
  design: classifyDesign,
  deadline: classifyDeadline,
  budget: classifyBudget,
  responsibilities: classifyResponsibilities,
  definition_of_done: classifyDefinitionOfDone,
};

export function analyzeRequest(requestText: string): AnalysisResult {
  if (!requestText.trim()) throw new Error("Paste a client request to get started.");
  if (requestText.length > MAX_REQUEST_LENGTH) {
    throw new Error(`Keep the request under ${MAX_REQUEST_LENGTH.toLocaleString()} characters.`);
  }

  const requirements = categories.map(({ id }) => classifiers[id](requestText));
  const questions: FollowUpQuestion[] = requirements
    .filter((requirement) => requirement.status !== "confirmed")
    .map((requirement) => ({
      id: `question-${requirement.category}`,
      text: categories.find((category) => category.id === requirement.category)!.question,
      priority: priorityByCategory[requirement.category],
      relatedCategory: requirement.category,
    }))
    .sort((left, right) => {
      const rank = { high: 0, medium: 1, low: 2 };
      return rank[left.priority] - rank[right.priority];
    });

  const confirmedCount = requirements.filter((item) => item.status === "confirmed").length;
  const summary = confirmedCount
    ? `Found ${confirmedCount} of 8 categories with specific details. Review the remaining questions before agreeing on scope.`
    : "No checklist categories have specific details yet. Start with the follow-up questions below.";

  return { summary, requirements, questions };
}
