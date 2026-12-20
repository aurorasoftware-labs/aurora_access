export const finalRoutes = [
  ["/start", "Help me choose a tool"],
  ["/learn", "Accessible lesson workflow"],
  ["/home", "Your personal dashboard"],
  ["/review/meaning", "Meaning-preservation review"],
  ["/privacy/receipt", "Processing privacy receipts"],
  ["/export/bundle", "Accessible sharing bundle"],
  ["/settings/workspace", "Simplified workspace"],
  ["/workspace/history", "Workspace undo and redo"],
  ["/documents/select", "Choose pages and sections"],
  ["/transcripts/translate", "Translate timed subtitles"],
  ["/library/search", "Search saved document contents"],
  ["/documents/coverage", "Processing coverage"],
  ["/reader/proofread", "OCR proofreading"],
  ["/export/print", "Accessible print layout"],
] as const;
export type Snapshot = {
  source: string;
  output: string;
  original: string;
  at: number;
  label: string;
};
export type Versions = { items: Snapshot[]; cursor: number };
export function captureVersion(state: Versions, value: Snapshot): Versions {
  const current = state.items[state.cursor];
  if (
    current &&
    current.source === value.source &&
    current.output === value.output &&
    current.original === value.original
  )
    return state;
  const items = [...state.items.slice(0, state.cursor + 1), value];
  while (
    items.length > 30 ||
    (items.length > 1 &&
      items.reduce(
        (n, v) => n + v.source.length + v.output.length + v.original.length,
        0,
      ) > 1200000)
  )
    items.shift();
  return { items, cursor: items.length - 1 };
}
export function selectedPages(raw: string, max = 100) {
  if (!raw.trim()) return undefined;
  const result = new Set<number>();
  for (const part of raw.split(",")) {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) throw Error("Use page numbers like 1,3-5.");
    const a = +m[1],
      b = +(m[2] || m[1]);
    if (a < 1 || b < a || b > max)
      throw Error(`Choose page numbers from 1 to ${max}.`);
    for (let i = a; i <= b; i++) result.add(i);
  }
  return [...result].sort((a, b) => a - b);
}
export type MeaningFlag = { kind: string; detail: string };
export function meaningFlags(source: string, output: string) {
  const flags: MeaningFlag[] = [];
  if (!source.trim() || !output.trim()) return flags;
  const numbers = (s: string) =>
    new Set(s.match(/(?<!\p{L})[-+]?\d+(?:[.,:/-]\d+)*(?:%|\b)/gu) || []);
  const first = numbers(source),
    second = numbers(output);
  for (const n of first)
    if (!second.has(n))
      flags.push({ kind: "Number/date missing or changed", detail: n });
  for (const n of second)
    if (!first.has(n))
      flags.push({ kind: "Number/date added or changed", detail: n });
  for (const phrase of [
    "not",
    "never",
    "unless",
    "may",
    "might",
    "at least",
    "at most",
    "approximately",
    "only if",
    "subject to",
  ]) {
    const re = new RegExp("\\b" + phrase + "\\b", "i");
    if (re.test(source) && !re.test(output))
      flags.push({ kind: "Qualification needs review", detail: phrase });
  }
  const names = new Set(
    source.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b/g) || [],
  );
  for (const name of names)
    if (!output.includes(name))
      flags.push({ kind: "Possible name changed", detail: name });
  return flags.slice(0, 100);
}
export function escapeHTML(raw: string) {
  return raw.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}
export function translatedSegments<
  T extends { start: number; end: number; text: string },
>(source: T[], raw: unknown) {
  const value = raw as { segments?: { id: number; text: string }[] };
  if (
    !Array.isArray(value?.segments) ||
    value.segments.length !== source.length
  )
    throw Error("Translation did not return every segment.");
  const map = new Map<number, string>();
  for (const s of value.segments) {
    if (
      !Number.isInteger(s.id) ||
      s.id < 0 ||
      s.id >= source.length ||
      map.has(s.id) ||
      typeof s.text !== "string" ||
      !s.text.trim() ||
      s.text.length > 5000
    )
      throw Error("Invalid subtitle translation.");
    map.set(s.id, s.text);
  }
  return source.map((s, i) => ({ ...s, text: map.get(i)! }));
}
