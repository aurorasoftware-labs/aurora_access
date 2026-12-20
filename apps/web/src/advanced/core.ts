export const additionalRoutes = [
  ["/translate/glossary", "Translation terminology", "language"],
  ["/reader/offline", "Offline documents", "library"],
  ["/study/review", "Spaced repetition", "learning"],
  ["/reader/goals", "Reading goals", "learning"],
  ["/documents/annotations", "PDF text annotations", "document"],
  ["/study/linked-summary", "Source-linked summaries", "assistance"],
  ["/assist/forms", "Form field explanations", "assistance"],
  ["/speech/board", "Communication board", "voice"],
  ["/documents/easy-read", "Easy Read documents", "assistance"],
  ["/transcripts/quality", "Caption quality review", "caption"],
  ["/meetings/actions", "Meeting action items", "assistance"],
  ["/privacy/redact", "Redaction preview", "privacy"],
  ["/usage/estimate", "Processing estimates", "privacy"],
  ["/documents/recovery", "Recover document batches", "document"],
  ["/settings/profiles", "Accessibility profiles", "profile"],
  ["/reader/epub", "EPUB reader", "book"],
  ["/reader/daisy", "DAISY book reader", "book"],
  ["/speech/pronunciation", "Pronunciation dictionary", "voice"],
  ["/reader/practice", "Reading-speed practice", "learning"],
  ["/reader/math", "Math expression reader", "structured"],
  ["/reader/tables", "Table reader", "structured"],
  ["/vision/charts", "Chart explanations", "visual"],
  ["/vision/alt-text", "Image description editor", "visual"],
  ["/documents/templates", "Accessible document templates", "document"],
  ["/documents/check", "Document accessibility checks", "document"],
  ["/reader/reading-guide", "Reading guide", "structured"],
  ["/captions/presentation", "Caption presentation window", "caption"],
  ["/transcripts/editor", "Transcript correction shortcuts", "caption"],
  ["/translate/detect", "Confirm document language", "language"],
  ["/translate/compare", "Compare provider translations", "language"],
  ["/library/collections", "Content collections", "library"],
  ["/library/duplicates", "Duplicate detection", "library"],
  ["/account/export", "Export account data", "privacy"],
  ["/privacy/session", "Session privacy controls", "privacy"],
  ["/community/requests", "Feature request board", "community"],
] as const;
export const languageNames = [
  "English",
  "Hindi",
  "Marathi",
  "Gujarati",
  "Tamil",
  "Telugu",
  "Bengali",
];
export function redactText(text: string, terms: string[] = []) {
  let next = text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[EMAIL]")
    .replace(/(?<!\w)\+?\d[\d ()-]{7,}\d(?!\w)/g, "[PHONE]");
  for (const term of terms
    .filter((t) => t.trim())
    .sort((a, b) => b.length - a.length))
    next = next.split(term).join("[REDACTED]");
  return next;
}
export function nextReview(
  previous: number,
  rating: "again" | "good" | "easy",
  now = Date.now(),
) {
  const days =
    rating === "again"
      ? 0
      : rating === "easy"
        ? Math.max(4, previous * 3)
        : Math.max(1, previous * 2);
  return { days, due: now + (days ? days * 86400000 : 600000) };
}
export function estimateUsage(chars: number, files = 1, output = 2000) {
  return {
    inputTokens: Math.ceil(chars / 3),
    outputTokens: output * files,
    calls: files,
  };
}
export function detectScript(text: string) {
  const matches: [string, RegExp][] = [
    ["Tamil", /[\u0B80-\u0BFF]/g],
    ["Telugu", /[\u0C00-\u0C7F]/g],
    ["Gujarati", /[\u0A80-\u0AFF]/g],
    ["Bengali", /[\u0980-\u09FF]/g],
    ["Hindi or Marathi", /[\u0900-\u097F]/g],
    ["English or another Latin-script language", /[A-Za-z]/g],
  ];
  return matches
    .map(([language, re]) => ({
      language,
      count: (text.match(re) || []).length,
    }))
    .sort((a, b) => b.count - a.count)[0];
}
export function parseDelimited(text: string) {
  const delimiter = text.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === delimiter && !quoted) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" && !quoted) {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (quoted) throw Error("Unclosed quoted cell.");
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ""));
    rows.push(row);
  }
  if (rows.length > 201 || rows.some((r) => r.length > 30))
    throw Error("Use at most 200 data rows and 30 columns.");
  return rows;
}
export type GlossaryTerm = { source: string; target: string };
export function normalizeText(text: string) {
  return text.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}
export function applyPronunciations(
  source: string,
  rules: { from: string; to: string }[],
) {
  let text = source;
  let positions = Array.from({ length: source.length }, (_, i) => i);
  for (const rule of rules) {
    if (!rule.from) continue;
    let offset = 0,
      next = "",
      mapped: number[] = [];
    while (true) {
      const at = text.indexOf(rule.from, offset);
      if (at < 0) {
        next += text.slice(offset);
        for (const position of positions.slice(offset)) mapped.push(position);
        break;
      }
      next += text.slice(offset, at) + rule.to;
      for (const position of positions.slice(offset, at)) mapped.push(position);
      for (let i = 0; i < rule.to.length; i++) mapped.push(positions[at]);
      offset = at + rule.from.length;
    }
    text = next;
    positions = mapped;
  }
  return { text, positions };
}
