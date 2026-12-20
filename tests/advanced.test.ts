import { expect, test } from "vitest";
import {
  additionalRoutes,
  applyPronunciations,
  redactText,
  nextReview,
  parseDelimited,
  detectScript,
  normalizeText,
  estimateUsage,
} from "../apps/web/src/advanced/core";
import { enhancementRoutes } from "../packages/shared/enhancements";
import {
  resolveArchivePath,
  clipSeconds,
} from "../apps/web/src/advanced/book-archive";
test("35 new routes are independent and do not replace the previous 25", () => {
  expect(additionalRoutes).toHaveLength(35);
  expect(
    new Set([...enhancementRoutes, ...additionalRoutes].map((r) => r[0])).size,
  ).toBe(60);
});
test("redaction removes email phone and exact manual phrases without interpreting regex", () => {
  expect(
    redactText(
      "A.B sent a note to learner@example.com. Call +91 98927 58104. Keep Axb.",
      ["A.B"],
    ),
  ).toBe("[REDACTED] sent a note to [EMAIL]. Call [PHONE]. Keep Axb.");
});
test("review scheduling retains a short retry and increasing successful intervals", () => {
  expect(nextReview(0, "again", 1000)).toEqual({ days: 0, due: 601000 });
  expect(nextReview(2, "good", 0).days).toBe(4);
  expect(nextReview(2, "easy", 0).days).toBe(6);
});
test("CSV parsing retains quoted delimiters escaped quotes and embedded newlines", () => {
  expect(
    parseDelimited('Name,Note\nA,"hello, world"\nB,"say ""yes""\nnext"'),
  ).toEqual([
    ["Name", "Note"],
    ["A", "hello, world"],
    ["B", 'say "yes"\nnext'],
  ]);
  expect(parseDelimited("a\tb\n1\t2")).toEqual([
    ["a", "b"],
    ["1", "2"],
  ]);
  expect(() => parseDelimited('a,"broken')).toThrow();
});
test("oversized tables are rejected instead of silently cropped", () => {
  expect(() => parseDelimited("a\n".repeat(203))).toThrow();
});
test("script detection states Devanagari ambiguity", () => {
  expect(detectScript("यह एक पाठ है").language).toBe("Hindi or Marathi");
  expect(detectScript("தமிழ் மொழி").language).toBe("Tamil");
});
test("duplicate comparison normalises compatibility and whitespace", () => {
  expect(normalizeText("ＡBC \n  text")).toBe(normalizeText("abc text"));
  expect(normalizeText("other")).not.toBe(normalizeText("abc text"));
});
test("usage estimate counts total supplied characters once and output per request", () => {
  expect(estimateUsage(3000, 5, 2000)).toEqual({
    inputTokens: 1000,
    outputTokens: 10000,
    calls: 5,
  });
});
test("archive references resolve internally and reject external or escaping paths", () => {
  expect(
    resolveArchivePath("OEBPS/chapters/a.smil", "../text/b.xhtml#part"),
  ).toBe("OEBPS/text/b.xhtml");
  expect(() => resolveArchivePath("a.opf", "../outside")).toThrow();
  expect(() =>
    resolveArchivePath("a.opf", "https://example.com/file"),
  ).toThrow();
  expect(clipSeconds("npt=00:01:02.5")).toBe(62.5);
  expect(clipSeconds("bad")).toBe(0);
});

test("pronunciation changes preserve source positions after expanded words", () => {
  const result = applyPronunciations("ASL works", [
    { from: "ASL", to: "Aurora Software Labs" },
  ]);
  expect(result.text).toBe("Aurora Software Labs works");
  expect(result.positions[result.text.indexOf("works")]).toBe(4);
});
