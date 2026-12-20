import { expect, test } from "vitest";
import {
  finalRoutes,
  captureVersion,
  selectedPages,
  meaningFlags,
  translatedSegments,
  type Versions,
} from "../apps/web/src/finish/core";
import { enhancementRoutes } from "../packages/shared/enhancements";
import { additionalRoutes } from "../apps/web/src/advanced/core";
import { sharingBundle } from "../apps/web/src/finish/exports";
import { unzipSync, strFromU8 } from "fflate";
import { route } from "../apps/api";
test("final 14 URLs are unique across all 74 additions", () => {
  expect(finalRoutes).toHaveLength(14);
  expect(
    new Set(
      [...enhancementRoutes, ...additionalRoutes, ...finalRoutes].map(
        (r) => r[0],
      ),
    ).size,
  ).toBe(74);
});
test("undo branching retains earlier versions and drops obsolete redo branch", () => {
  let s: Versions = { items: [], cursor: -1 };
  for (const source of ["a", "ab", "abc"])
    s = captureVersion(s, {
      source,
      output: "",
      original: "",
      at: 1,
      label: "edit",
    });
  s = { ...s, cursor: 1 };
  s = captureVersion(s, {
    source: "changed",
    output: "",
    original: "",
    at: 2,
    label: "edit",
  });
  expect(s.items.map((v) => v.source)).toEqual(["a", "ab", "changed"]);
  expect(captureVersion(s, { ...s.items[2], at: 3 })).toBe(s);
});
test("version history bounds count and retained text budget", () => {
  let s: Versions = { items: [], cursor: -1 };
  for (let i = 0; i < 50; i++)
    s = captureVersion(s, {
      source: "x".repeat(50000) + i,
      output: "",
      original: "",
      at: i,
      label: "edit",
    });
  expect(s.items.length).toBeLessThanOrEqual(30);
  expect(s.items.reduce((n, v) => n + v.source.length, 0)).toBeLessThanOrEqual(
    1200000,
  );
  expect(s.cursor).toBe(s.items.length - 1);
});
test("page selection parses ranges and rejects invalid and escaping selections", () => {
  expect(selectedPages("1,3-5,3")).toEqual([1, 3, 4, 5]);
  expect(selectedPages("")).toBeUndefined();
  for (const value of ["0", "4-2", "1,a", "101", "1,,3"])
    expect(() => selectedPages(value)).toThrow();
});
test("meaning review catches numbers dates names and qualifications without claiming semantic proof", () => {
  const flags = meaningFlags(
    "John Smith may pay 25% by 2026-12-20, unless exempt.",
    "Jane Doe must pay 50%.",
  );
  expect(flags).toContainEqual({
    kind: "Number/date missing or changed",
    detail: "25%",
  });
  expect(flags.some((f) => f.detail === "2026-12-20")).toBe(true);
  expect(flags.some((f) => f.detail === "unless")).toBe(true);
  expect(flags.some((f) => f.detail === "John Smith")).toBe(true);
});
test("subtitle translation matches IDs and always preserves source timing and speaker metadata", () => {
  const source = [
    { start: 1.25, end: 2.5, text: "One", speaker: "A" },
    { start: 3, end: 5, text: "Two", speaker: "B" },
  ];
  expect(
    translatedSegments(source, {
      segments: [
        { id: 1, text: "दोन", start: 99 },
        { id: 0, text: "एक", end: 900 },
      ],
    }),
  ).toEqual([
    { ...source[0], text: "एक" },
    { ...source[1], text: "दोन" },
  ]);
  expect(() =>
    translatedSegments(source, { segments: [{ id: 0, text: "Only one" }] }),
  ).toThrow();
  expect(() =>
    translatedSegments(source, {
      segments: [
        { id: 0, text: "A" },
        { id: 0, text: "B" },
      ],
    }),
  ).toThrow();
});
test("sharing ZIP contains actual DOCX heading XML and only selected text parts", async () => {
  const zip = unzipSync(
    await sharingBundle(
      "Title <script>not executable</script>",
      [
        {
          name: "source.txt",
          heading: "Source",
          text: "# Lesson\nPlants use sunlight.",
        },
      ],
      [],
      true,
    ),
  );
  expect(Object.keys(zip)).toContain("accessible-document.docx");
  expect(zip["translation.txt"]).toBeUndefined();
  expect(strFromU8(zip["index.html"])).toContain(
    "&lt;script&gt;not executable&lt;/script&gt;",
  );
  const docx = unzipSync(zip["accessible-document.docx"]);
  expect(strFromU8(docx["word/document.xml"])).toContain(
    "Plants use sunlight.",
  );
  expect(strFromU8(docx["word/document.xml"])).toContain("Heading1");
  expect(Object.keys(zip).some((k) => /key|profile|receipt/i.test(k))).toBe(
    false,
  );
});
test("subtitle source with duplicate IDs is rejected before any provider request", async () => {
  let calls = 0;
  const fetcher: typeof fetch = async () => {
    calls++;
    throw Error("Must not call");
  };
  await expect(
    route(
      [{ name: "groq", key: "synthetic", textModel: "synthetic" }],
      {
        operation: "simplify",
        text: JSON.stringify({
          segments: [
            { id: 0, text: "One" },
            { id: 0, text: "Two" },
          ],
        }),
        format: "subtitle-translate",
        language: "Hindi",
        mode: "Simple",
        consent: true,
      },
      fetcher,
    ),
  ).rejects.toThrow();
  expect(calls).toBe(0);
});
test("server rejects missing subtitle response IDs and accepts complete reordered response", async () => {
  const input = {
    operation: "simplify" as const,
    text: JSON.stringify({
      segments: [
        { id: 0, text: "One" },
        { id: 1, text: "Two" },
      ],
    }),
    format: "subtitle-translate" as const,
    language: "Hindi",
    mode: "Simple",
    consent: true as const,
  };
  let valid = false;
  const model = "synthetic-subtitles-model";
  const fetcher: typeof fetch = async (url) =>
    String(url).endsWith("/models")
      ? Response.json({ data: [{ id: model }] })
      : Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  segments: valid
                    ? [
                        { id: 1, text: "दोन" },
                        { id: 0, text: "एक" },
                      ]
                    : [{ id: 0, text: "एक" }],
                }),
              },
            },
          ],
        });
  await expect(
    route(
      [{ name: "gemini", key: "synthetic", textModel: model }],
      input,
      fetcher,
    ),
  ).rejects.toThrow("No configured provider succeeded");
  valid = true;
  const output = await route(
    [{ name: "gemini", key: "synthetic", textModel: model }],
    input,
    fetcher,
  );
  expect(JSON.parse(output.text).segments).toHaveLength(2);
});
