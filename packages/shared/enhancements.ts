export const enhancementRoutes = [
  ["/captions/bilingual", "Live bilingual captions", "captions"],
  ["/transcripts/search", "Search transcripts", "transcript"],
  ["/transcripts/speakers", "Speaker labels", "transcript"],
  ["/captions/vocabulary", "Speech vocabulary", "config"],
  ["/captions/corrections", "Caption correction dictionary", "config"],
  ["/speech/export", "Download spoken audio", "speech"],
  ["/reader/offline-languages", "Offline OCR languages", "offline"],
  ["/reader/parallel", "Parallel translated reading", "reading"],
  ["/reader/bookmarks", "Reading bookmarks", "reading"],
  ["/reader/focus", "Reading ruler", "reading"],
  ["/reader/dictionary", "Word explanations", "study"],
  ["/reader/glossary", "Personal glossary", "reading"],
  ["/study/questions", "Ask your document", "study"],
  ["/study/flashcards", "Study flashcards", "study"],
  ["/study/quiz", "Comprehension quiz", "study"],
  ["/study/export", "Accessible study exports", "documents"],
  ["/documents/batch", "Batch document processing", "documents"],
  ["/documents/compare", "Compare documents", "documents"],
  ["/settings/shortcuts", "Keyboard shortcuts", "config"],
  ["/settings/voice-commands", "Custom voice commands", "config"],
  ["/settings/switch-control", "Single-switch navigation", "config"],
  ["/browser/actions", "Browser right-click actions", "browser"],
  ["/audit/history", "Audit history and comparison", "audit"],
  ["/audit/site", "Multi-page website audit", "audit"],
  ["/management/budgets", "Demo budgets and alerts", "budget"],
] as const;
export type EnhancementPath = (typeof enhancementRoutes)[number][0];
export type Correction = { from: string; to: string };
export function correctCaption(text: string, corrections: Correction[]) {
  let output = text;
  for (const item of [...corrections].sort(
    (a, b) => b.from.length - a.from.length,
  )) {
    if (!item.from.trim()) continue;
    const escaped = item.from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    output = output.replace(
      new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu"),
      () => item.to,
    );
  }
  return output;
}
export function parseTimedText(raw: string) {
  const blocks = raw
    .replace(/\r/g, "")
    .replace(/^WEBVTT[^\n]*\n/, "")
    .trim()
    .split(/\n\s*\n/);
  const time = (value: string) => {
    const parts = value.replace(",", ".").split(":").map(Number);
    return parts.reduce((n, p) => n * 60 + p, 0);
  };
  return blocks.flatMap((block) => {
    const lines = block.split("\n");
    const index = lines.findIndex((line) => line.includes("-->"));
    if (index < 0) return [];
    const match = lines[index].match(
      /(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})/,
    );
    if (!match) return [];
    const start = time(match[1]),
      end = time(match[2]);
    const text = lines
      .slice(index + 1)
      .join(" ")
      .replace(/<[^>]*>/g, "")
      .trim();
    return Number.isFinite(start) && end > start && start >= 0 && text
      ? [{ start, end, text }]
      : [];
  });
}
