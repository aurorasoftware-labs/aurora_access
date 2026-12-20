import { expect, test, vi, beforeEach } from "vitest";
const mock = vi.hoisted(() => ({ read: [] as number[], fail: 0 }));
vi.mock("pdfjs-dist", () => ({
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: 3,
      getPage: async (n: number) => {
        mock.read.push(n);
        if (n === mock.fail) throw Error("Synthetic damaged page");
        return {
          getTextContent: async () => ({
            items: [
              {
                str: `Page ${n} contains readable synthetic source text.`,
                hasEOL: true,
              },
            ],
          }),
          cleanup() {},
        };
      },
    }),
    destroy: async () => {},
  }),
}));
import { extractDocument } from "../apps/web/src/documents";
beforeEach(() => {
  mock.read = [];
  mock.fail = 0;
  vi.stubGlobal("window", { dispatchEvent: vi.fn() });
  vi.stubGlobal("location", { pathname: "/documents/select" });
});
const file = {
  name: "synthetic.pdf",
  size: 500,
  arrayBuffer: async () => new ArrayBuffer(0),
} as File;
test("unselected PDF pages are never extracted and are marked skipped", async () => {
  const text = await extractDocument(file, () => {}, undefined, "eng", {
    pages: [1, 3],
  });
  expect(mock.read).toEqual([1, 3]);
  expect(text).toContain("Page 1");
  expect(text).not.toContain("Page 2");
  const calls = vi
    .mocked(window.dispatchEvent)
    .mock.calls.map(([e]) => (e as CustomEvent).detail)
    .filter((r) => r?.units);
  expect(calls.at(-1).units[1]).toMatchObject({
    number: 2,
    status: "skipped",
    reason: "Not selected",
  });
});
test("continuing a damaged PDF retains other pages and records the failure", async () => {
  mock.fail = 2;
  const text = await extractDocument(file, () => {}, undefined, "eng", {
    continueOnError: true,
  });
  expect(text).toContain("Page 1");
  expect(text).toContain("Page 3");
  const reports = vi
    .mocked(window.dispatchEvent)
    .mock.calls.map(([e]) => (e as CustomEvent).detail)
    .filter((r) => r?.units);
  expect(reports.at(-1).units[1].status).toBe("failed");
});
test("character limit explicitly records partial and unattempted pages", async () => {
  const text = await extractDocument(file, () => {}, undefined, "eng", {
    maxCharacters: 20,
  });
  expect(text).toHaveLength(20);
  expect(mock.read).toEqual([1]);
  const reports = vi
    .mocked(window.dispatchEvent)
    .mock.calls.map(([e]) => (e as CustomEvent).detail)
    .filter((r) => r?.units);
  expect(reports.at(-1).truncated).toBe(true);
  expect(reports.at(-1).units.map((u: any) => u.status)).toEqual([
    "partial",
    "skipped",
    "skipped",
  ]);
});
test("document receipts contain no source text or credentials", async () => {
  await extractDocument(file, () => {}, undefined, "eng", { pages: [1] });
  const events = vi
    .mocked(window.dispatchEvent)
    .mock.calls.map(([e]) => e as CustomEvent)
    .filter((e) => e.type === "aurora-receipt");
  expect(events).not.toHaveLength(0);
  for (const e of events) {
    expect(e.detail).not.toHaveProperty("text");
    expect(e.detail).not.toHaveProperty("key");
    expect(JSON.stringify(e.detail)).not.toContain(
      "readable synthetic source text",
    );
  }
});
