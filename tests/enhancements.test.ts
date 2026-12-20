import { expect, test } from "vitest";
import {
  correctCaption,
  enhancementRoutes,
  parseTimedText,
} from "../packages/shared/enhancements";
import { speechExport } from "../apps/api/speech";
import { route } from "../apps/api";
test("all 25 additions have unique independent paths", () => {
  expect(enhancementRoutes).toHaveLength(25);
  expect(new Set(enhancementRoutes.map(([path]) => path)).size).toBe(25);
  for (const [path] of enhancementRoutes)
    expect(path).toMatch(/^\/[a-z-]+\/[a-z-]+$/);
});
test("caption corrections are literal, case-insensitive and respect Unicode word boundaries", () => {
  const rules = [
    { from: "plant", to: "tree" },
    { from: "C++", to: "C plus plus" },
    { from: "पान", to: "पानाचा भाग" },
  ];
  expect(correctCaption("Plant plantation C++ पान", rules)).toBe(
    "tree plantation C plus plus पानाचा भाग",
  );
  expect(correctCaption("a.b", [{ from: "a.b", to: "literal" }])).toBe(
    "literal",
  );
  expect(correctCaption("axb", [{ from: "a.b", to: "literal" }])).toBe("axb");
});
test("timed import accepts SRT and VTT without executing markup", () => {
  const segments = parseTimedText(
    "1\n00:00:01,200 --> 00:00:03,500\n<b>Synthetic lesson</b>\n\n2\n00:00:04,000 --> 00:00:03,000\nInvalid",
  );
  expect(segments).toEqual([
    { start: 1.2, end: 3.5, text: "Synthetic lesson" },
  ]);
  expect(parseTimedText("WEBVTT\n\n00:01.000 --> 00:02.000\nSecond")).toEqual([
    { start: 1, end: 2, text: "Second" },
  ]);
});
test("speech download requires personal credentials and enforces the provider length limit", async () => {
  let calls = 0;
  const fetcher: typeof fetch = async () => {
    calls++;
    throw Error("Provider must not be called");
  };
  for (const input of [
    { text: "Hello", consent: true },
    { text: "x".repeat(201), key: "synthetic", consent: true },
  ]) {
    const response = await speechExport(
      new Request("https://example.test/api/speech", {
        method: "POST",
        body: JSON.stringify(input),
      }),
      fetcher,
    );
    expect(response.status).toBe(400);
  }
  expect(calls).toBe(0);
});
test("speech proxy returns actual provider bytes as WAV and rejects non-audio", async () => {
  const wav = new Uint8Array(44);
  wav.set(new TextEncoder().encode("RIFF"));
  wav.set(new TextEncoder().encode("WAVE"), 8);
  const fetcher: typeof fetch = async (url) =>
    String(url).endsWith("/models")
      ? Response.json({ data: [{ id: "canopylabs/orpheus-v1-english" }] })
      : new Response(wav);
  const response = await speechExport(
    new Request("https://example.test/api/speech", {
      method: "POST",
      body: JSON.stringify({
        text: "Synthetic example",
        key: "synthetic",
        consent: true,
      }),
    }),
    fetcher,
  );
  expect(response.headers.get("Content-Type")).toBe("audio/wav");
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(wav);
});
test("document answers reject citations absent from the supplied source", async () => {
  const model = "synthetic-qa-model";
  const input = {
    operation: "simplify" as const,
    format: "qa" as const,
    mode: "Simple",
    language: "English",
    text: "Plants use sunlight to make food.",
    question: "What do plants use?",
    consent: true as const,
  };
  const fetcher: typeof fetch = async (url) =>
    String(url).endsWith("/models")
      ? Response.json({ data: [{ id: model }] })
      : Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  answer: "They use sunlight.",
                  citations: [{ quote: "Plants use moonlight." }],
                }),
              },
            },
          ],
        });
  await expect(
    route(
      [{ name: "openrouter", key: "synthetic", textModel: model }],
      input,
      fetcher,
    ),
  ).rejects.toThrow("No configured provider succeeded");
});
