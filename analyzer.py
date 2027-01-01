import re
from collections.abc import Callable
from typing import Literal, TypedDict

MAX_REQUEST_LENGTH = 10_000
MAX_BODY_LENGTH = MAX_REQUEST_LENGTH * 4 + 1024

FindingStatus = Literal["confirmed", "unclear", "missing"]


class Evidence(TypedDict):
    quote: str
    start: int
    end: int


class Finding(TypedDict):
    key: str
    label: str
    status: FindingStatus
    value: str
    evidence: list[Evidence]


class Question(TypedDict):
    key: str
    question: str
    priority: int


class Readiness(TypedDict):
    settled: int
    total: int


class AnalysisResult(TypedDict):
    original_request: str
    findings: list[Finding]
    questions: list[Question]
    readiness: Readiness


CHECKLIST: tuple[tuple[str, str], ...] = (
    ("pages", "Pages"),
    ("features", "Features"),
    ("content", "Content"),
    ("design", "Design"),
    ("deadline", "Deadline"),
    ("budget", "Budget"),
    ("responsibilities", "Responsibilities"),
    ("definition_of_done", "Definition of done"),
)

UNCLEAR_STYLE = (
    "modern",
    "contemporary",
    "sleek",
    "clean",
    "simple",
    "minimal",
    "beautiful",
    "premium",
    "professional",
    "user-friendly",
    "on-brand",
    "cool",
)
UNCLEAR_TIMING = ("quickly", "soon", "asap", "at the earliest", "when possible")
FEATURE_TERMS = (
    "contact form",
    "gallery",
    "booking",
    "checkout",
    "search",
    "blog",
    "newsletter",
    "login",
    "sign-up",
    "dashboard",
    "map",
    "calendar",
    "payment",
)
CONTENT_TERMS = ("photos", "images", "copy", "text", "logo", "product descriptions")
PAGE_TERMS = (
    "home",
    "landing",
    "about",
    "contact",
    "services",
    "pricing",
    "faq",
    "portfolio",
    "shop",
)


def _snippet(text: str, start: int, end: int) -> Evidence:
    left = max(text.rfind(mark, 0, start) for mark in ".!?\n") + 1
    boundaries = [text.find(mark, end) for mark in ".!?\n"]
    right = min((position + 1 for position in boundaries if position >= 0), default=len(text))
    while left < right and text[left].isspace():
        left += 1
    while right > left and text[right - 1].isspace():
        right -= 1
    return {"quote": text[left:right], "start": left, "end": right}


def _matches(text: str, terms: tuple[str, ...]) -> list[re.Match[str]]:
    pattern = re.compile(
        r"\b(?:" + "|".join(re.escape(term) for term in terms) + r")\b",
        re.IGNORECASE,
    )
    return list(pattern.finditer(text))


def _first(text: str, patterns: tuple[str, ...]) -> re.Match[str] | None:
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return match
    return None


def _finding(
    key: str,
    label: str,
    status: FindingStatus,
    value: str,
    text: str,
    matches: list[re.Match[str]],
) -> Finding:
    evidence = [_snippet(text, match.start(), match.end()) for match in matches]
    return {
        "key": key,
        "label": label,
        "status": status,
        "value": value,
        "evidence": evidence,
    }


def _classify_pages(text: str) -> Finding:
    label = "Pages"
    named_pages: list[re.Match[str]] = [
        match
        for match in _matches(text, PAGE_TERMS)
        if re.match(r"\s+pages?\b", text[match.end() :], re.IGNORECASE)
    ]
    page_lists = re.finditer(
        r"\bpages?\s*(?:list\s*)?(?::|include(?:s)?|are)\s*([^.!?\n]+)",
        text,
        re.IGNORECASE,
    )
    for page_list in page_lists:
        names = _matches(page_list.group(1), PAGE_TERMS)
        for match in names:
            name_pattern = re.compile(re.escape(match.group(0)), re.IGNORECASE)
            name_match = name_pattern.search(text, page_list.start(1), page_list.end(1))
            if name_match:
                named_pages.append(name_match)
    named_pages.sort(key=lambda match: match.start())
    if named_pages:
        return _finding(
            "pages",
            label,
            "confirmed",
            ", ".join(dict.fromkeys(match.group(0) for match in named_pages)),
            text,
            named_pages,
        )
    return _finding("pages", label, "missing", "To be confirmed: not stated", text, [])


def _classify_features(text: str) -> Finding:
    matches = _matches(text, FEATURE_TERMS)
    if matches:
        values = []
        for match in matches:
            sentence = _snippet(text, match.start(), match.end())
            prefix = text[sentence["start"] : match.start()]
            excluded = re.search(
                r"(?:\bno(?:\s+\w+){0,2}\s+|"
                r"\b(?:don't|do not|won't|will not)\s+(?:need|include|want)\s+(?:a\s+|an\s+|the\s+)?|"
                r"\bwithout\s+(?:a\s+|an\s+|the\s+)?)$",
                prefix,
                re.IGNORECASE,
            )
            value = match.group(0)
            values.append(f"{value} (not needed)" if excluded else value)
        return _finding(
            "features",
            "Features",
            "confirmed",
            ", ".join(dict.fromkeys(values)),
            text,
            matches,
        )
    return _finding("features", "Features", "missing", "To be confirmed: not stated", text, [])


def _classify_content(text: str) -> Finding:
    matches = _matches(text, CONTENT_TERMS)
    generic = _first(text, (r"\bcontent\b", r"\bassets\b"))
    if matches:
        return _finding(
            "content",
            "Content",
            "confirmed",
            ", ".join(dict.fromkeys(match.group(0) for match in matches)),
            text,
            matches,
        )
    if generic:
        return _finding(
            "content",
            "Content",
            "unclear",
            "To be confirmed: " + generic.group(0),
            text,
            [generic],
        )
    return _finding("content", "Content", "missing", "To be confirmed: not stated", text, [])


def _classify_design(text: str) -> Finding:
    vague = _matches(text, UNCLEAR_STYLE)
    if vague:
        return _finding(
            "design",
            "Design",
            "unclear",
            "To be confirmed: " + ", ".join(dict.fromkeys(match.group(0) for match in vague)),
            text,
            vague,
        )
    concrete = _first(
        text,
        (
            r"\b(?:blue|red|green|yellow|black|white|purple|orange|pink)\s+(?:and\s+\w+\s+)?(?:color|colou?r|palette|background|theme)\b",
            r"\b(?:color|colour|palette|theme)\s*[:=]\s*[^,.!?\n]+",
        ),
    )
    if concrete:
        return _finding("design", "Design", "confirmed", concrete.group(0), text, [concrete])
    return _finding("design", "Design", "missing", "To be confirmed: not stated", text, [])


def _classify_deadline(text: str) -> Finding:
    vague = _matches(text, UNCLEAR_TIMING)
    if vague:
        return _finding(
            "deadline",
            "Deadline",
            "unclear",
            "To be confirmed: " + ", ".join(dict.fromkeys(match.group(0) for match in vague)),
            text,
            vague,
        )
    precise = _first(
        text,
        (
            r"\b(?:by|before|due(?:\s+on)?|deadline(?:\s+is)?|deliver(?:y)?\s+on)\s+"
            r"(?:(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b|"
            r"\d{4}-\d{1,2}-\d{1,2}\b|"
            r"\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b|"
            r"(?:January|February|March|April|May|June|July|August|September|October|November|December)"
            r"\s+\d{1,2}(?:,?\s+\d{4})?\b|"
            r"\d+\s+(?:days?|weeks?)\b)",
            r"\b(?:deadline|due date|delivery date)\s*[:=]\s*[^,.!?\n]+",
        ),
    )
    if precise:
        return _finding("deadline", "Deadline", "confirmed", precise.group(0), text, [precise])
    return _finding("deadline", "Deadline", "missing", "To be confirmed: not stated", text, [])


def _classify_budget(text: str) -> Finding:
    amount = _first(
        text,
        (
            r"(?:[$€£₹]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?)",
            r"\b\d[\d,]*(?:\.\d{1,2})?\s?(?:USD|EUR|GBP|INR|dollars?|rupees?)\b",
        ),
    )
    if amount:
        surrounding = text[max(0, amount.start() - 24) : amount.start()]
        approximate = re.search(r"\b(?:about|around|approximately|roughly|maybe)\s*$", surrounding, re.I)
        status = "unclear" if approximate else "confirmed"
        value = ("To be confirmed: " if approximate else "") + amount.group(0)
        return _finding("budget", "Budget", status, value, text, [amount])
    mention = _first(text, (r"\bbudget\b",))
    if mention:
        return _finding(
            "budget",
            "Budget",
            "unclear",
            "To be confirmed: amount not stated",
            text,
            [mention],
        )
    return _finding("budget", "Budget", "missing", "To be confirmed: not stated", text, [])


def _classify_responsibilities(text: str) -> Finding:
    assignment = _first(
        text,
        (
            r"\b(?:i|we|client|you)\s+(?:will|can|should|must)\s+"
            r"(?:send|provide|supply|write|create|handle|deliver|approve|review)\b[^.!?\n]*",
            r"\b(?:i'?ll|we'?ll|you'?ll)\s+"
            r"(?:send|provide|supply|write|create|handle|deliver|approve|review)\b[^.!?\n]*",
        ),
    )
    if assignment:
        return _finding(
            "responsibilities",
            "Responsibilities",
            "confirmed",
            assignment.group(0).strip(),
            text,
            [assignment],
        )
    mention = _first(text, (r"\b(?:responsibilit(?:y|ies)|client will|we will|i will)\b",))
    if mention:
        return _finding(
            "responsibilities",
            "Responsibilities",
            "unclear",
            "To be confirmed: who supplies what",
            text,
            [mention],
        )
    return _finding(
        "responsibilities",
        "Responsibilities",
        "missing",
        "To be confirmed: not stated",
        text,
        [],
    )


def _classify_definition_of_done(text: str) -> Finding:
    criterion = _first(
        text,
        (
            r"\b(?:approved|approval|sign[- ]off|accepted|acceptance criteria|"
            r"launch(?:ed)?|live on|working on|passes? (?:the )?tests?)\b[^.!?\n]*",
            r"\b(?:done|complete|completed)\s+(?:when|once|if)\b[^.!?\n]*",
        ),
    )
    if criterion:
        return _finding(
            "definition_of_done",
            "Definition of done",
            "confirmed",
            criterion.group(0).strip(),
            text,
            [criterion],
        )
    return _finding(
        "definition_of_done",
        "Definition of done",
        "missing",
        "To be confirmed: not stated",
        text,
        [],
    )


CLASSIFIERS: tuple[Callable[[str], Finding], ...] = (
    _classify_pages,
    _classify_features,
    _classify_content,
    _classify_design,
    _classify_deadline,
    _classify_budget,
    _classify_responsibilities,
    _classify_definition_of_done,
)

QUESTION_TEMPLATES = {
    "pages": "Which pages should the website include?",
    "features": "Which features are essential for the first version?",
    "content": "Who will supply the final text, images, and other content?",
    "design": "What visual references, colors, or examples should guide the design?",
    "deadline": "What exact date should the first version be ready by?",
    "budget": "What budget range should this fit?",
    "responsibilities": "Who will provide each asset and approve the work?",
    "definition_of_done": "What must be true for you to consider the project complete?",
}


def analyze_request(request: str) -> AnalysisResult:
    if not request.strip():
        raise ValueError("Paste a client request to get started.")
    if len(request) > MAX_REQUEST_LENGTH:
        raise ValueError(f"Keep the request under {MAX_REQUEST_LENGTH:,} characters.")

    findings = [classify(request) for classify in CLASSIFIERS]
    for finding in findings:
        for quote in finding["evidence"]:
            if request[quote["start"] : quote["end"]] != quote["quote"]:
                raise RuntimeError("Evidence did not match the original request.")

    questions: list[Question] = [
        {
            "key": finding["key"],
            "question": QUESTION_TEMPLATES[finding["key"]],
            "priority": index + 1,
        }
        for index, finding in enumerate(findings)
        if finding["status"] != "confirmed"
    ]
    settled = sum(finding["status"] == "confirmed" for finding in findings)
    return {
        "original_request": request,
        "findings": findings,
        "questions": questions,
        "readiness": {"settled": settled, "total": len(CHECKLIST)},
    }
