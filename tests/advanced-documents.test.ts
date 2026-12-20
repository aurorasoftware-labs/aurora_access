import { beforeAll, expect, test, vi } from "vitest";
import { DOMParser } from "linkedom";
import { zipSync, strToU8 } from "fflate";
import { parseBook } from "../apps/web/src/advanced/book-archive";
import { describeMath } from "../apps/web/src/advanced/math";
import { checkMarkup } from "../apps/web/src/advanced/document-check";
beforeAll(() => vi.stubGlobal("DOMParser", DOMParser));
const s = strToU8;
test("EPUB follows spine order and omits executable markup from readable text", () => {
  const data = zipSync({
    "META-INF/container.xml": s(
      '<container><rootfile full-path="book.opf"/></container>',
    ),
    "book.opf": s(
      '<package><manifest><item id="second" href="second.xhtml"/><item id="first" href="first.xhtml"/></manifest><spine><itemref idref="first"/><itemref idref="second"/></spine></package>',
    ),
    "first.xhtml": s(
      "<html><body><h1>First chapter</h1><p>Safe source.</p><script>must not read</script></body></html>",
    ),
    "second.xhtml": s(
      "<html><body><h1>Second chapter</h1><p>Next source.</p></body></html>",
    ),
  });
  const book = parseBook(data);
  expect(book).toHaveLength(2);
  expect(book[0].text).toContain("Safe source.");
  expect(book[0].text).not.toContain("must not read");
  expect(book[1].text).toContain("Next source.");
});
test("DAISY SMIL uses the matching text fragment and included audio clip times", () => {
  const data = zipSync({
    "section.smil": s(
      '<smil><body><par><text src="text.html#p2"/><audio src="audio.wav" clipBegin="npt=1s" clipEnd="npt=2s"/></par></body></smil>',
    ),
    "text.html": s(
      '<html><body><p id="p1">Other text.</p><p id="p2" class="page">Page two.</p></body></html>',
    ),
    "audio.wav": new Uint8Array([82, 73, 70, 70]),
  });
  const book = parseBook(data, true);
  expect(book[0]).toMatchObject({
    text: "Page two.",
    page: "Page two.",
    start: 1,
    end: 2,
    audioName: "audio.wav",
  });
  expect(book[0].audio?.length).toBe(4);
});
test("book import rejects protected-resource declarations and oversized expanded content", () => {
  expect(() =>
    parseBook(zipSync({ "META-INF/encryption.xml": s("<encryption/>") })),
  ).toThrow("protected");
  expect(() =>
    parseBook(zipSync({ "large.txt": new Uint8Array(30000001) })),
  ).toThrow("large");
});
test("MathML exposes fraction structure without executing arbitrary markup", () => {
  const result = describeMath(
    "<math><mfrac><mi>x</mi><mn>2</mn></mfrac></math>",
  );
  expect(result.speech).toContain("numerator x and denominator 2");
  expect(() => describeMath("<math><script>alert(1)</script></math>")).toThrow(
    "Unsupported",
  );
});
test("structural document checks identify missing alt, skipped headings and table headers", () => {
  const findings = checkMarkup(
    '<html><head><title>Test</title></head><body><h1>Main</h1><h3>Skip</h3><img src="x"><a href="#">click here</a><table><tr><td>Cell</td></tr></table></body></html>',
  );
  expect(findings).toContain("Image is missing an alt attribute.");
  expect(findings).toContain("Heading levels skip a level.");
  expect(findings).toContain("Table has no header cells.");
});
