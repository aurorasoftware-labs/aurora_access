import { emitReceipt } from "./finish/tracking";
import { planUnits, announceCoverage } from "./finish/coverage";
import type { Coverage, CoverageUnit } from "./finish/state";
import type { ImageLike } from "tesseract.js";
export async function localOCR(
  image: ImageLike,
  status: (message: string) => void,
  signal?: AbortSignal,
  language = "eng",
) {
  const { createWorker } = await import("tesseract.js");
  if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
  const worker = await createWorker(language, 1, {
    cacheMethod: "none",
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/core",
    langPath: "/ocr/lang",
    logger: (m) =>
      status(
        "Local OCR: " +
          m.status +
          " " +
          Math.round((m.progress ?? 0) * 100) +
          "%",
      ),
  });
  const cancel = () => {
    void worker.terminate();
  };
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    signal?.removeEventListener("abort", cancel);
    await worker.terminate();
  }
}
export type ExtractionOptions = {
  pages?: number[];
  continueOnError?: boolean;
  maxCharacters?: number;
};
export async function extractDocument(
  file: File,
  status: (message: string) => void,
  signal?: AbortSignal,
  language = "eng",
  options: ExtractionOptions = {},
) {
  const report: Coverage = {
    id: crypto.randomUUID(),
    at: Date.now(),
    kind: /\.pdf$/i.test(file.name) ? "PDF" : "Document",
    units: [{ number: 0, status: "pending", characters: 0, included: 0 }],
    characters: 0,
    truncated: false,
  };
  const max = Math.min(200000, Math.max(1, options.maxCharacters || 200000));
  const receipt = emitReceipt({
    operation: "Local document extraction",
    destination: "local",
    status: "started",
    characters: 0,
    storage: "Source and coverage remain in tab memory",
  });
  const publish = () => announceCoverage(report);
  publish();
  function accept(text: string, unit: CoverageUnit) {
    const remaining = Math.max(0, max - report.characters);
    const included = text.slice(0, remaining);
    unit.characters = text.length;
    unit.included = included.length;
    unit.status = included.length < text.length ? "partial" : "success";
    if (unit.status === "partial") {
      report.truncated = true;
      unit.reason =
        "Character limit reached; only this page excerpt is included";
    }
    report.characters += included.length;
    publish();
    return included;
  }
  try {
    if (file.size > 5 * 1024 * 1024)
      throw Error("Files must be 5 MB or smaller.");
    let result = "";
    if (/\.pdf$/i.test(file.name)) {
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).href;
      const task = pdf.getDocument({ data: await file.arrayBuffer() });
      const cancel = () => void task.destroy();
      signal?.addEventListener("abort", cancel, { once: true });
      try {
        const document = await task.promise;
        if (document.numPages > 100)
          throw Error("Choose a PDF with 100 pages or fewer.");
        report.units = planUnits(document.numPages, options.pages);
        publish();
        let scans = 0;
        const output: string[] = [];
        for (const unit of report.units) {
          if (unit.status === "skipped") continue;
          if (signal?.aborted)
            throw new DOMException("Cancelled", "AbortError");
          if (report.characters >= max) {
            unit.status = "skipped";
            unit.reason = "Character limit reached before this page";
            report.truncated = true;
            publish();
            continue;
          }
          status(
            `Extracting page ${unit.number} of ${document.numPages} locally…`,
          );
          let page: Awaited<ReturnType<typeof document.getPage>> | undefined;
          try {
            page = await document.getPage(unit.number);
            const content = await page.getTextContent();
            let text = content.items
              .map((item) =>
                "str" in item
                  ? item.str + ("hasEOL" in item && item.hasEOL ? "\n" : " ")
                  : "",
              )
              .join("")
              .trim();
            if (text.length < 15) {
              if (++scans > 20)
                throw Error(
                  "Local OCR supports up to 20 scanned pages per request. Select fewer scanned pages.",
                );
              const viewport = page.getViewport({ scale: 1.5 });
              if (viewport.width * viewport.height > 16000000)
                throw Error("Scanned page is too large to rasterize.");
              const canvas = window.document.createElement("canvas");
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              try {
                await page.render({
                  canvas,
                  canvasContext: canvas.getContext("2d")!,
                  viewport,
                }).promise;
                text = await localOCR(canvas, status, signal, language);
              } finally {
                canvas.width = 0;
                canvas.height = 0;
              }
            }
            if (signal?.aborted)
              throw new DOMException("Cancelled", "AbortError");
            output.push(
              accept(
                (output.length ? "\n\n" : "") +
                  "# Page " +
                  unit.number +
                  "\n\n" +
                  text,
                unit,
              ),
            );
          } catch (error) {
            if (signal?.aborted || (error as Error).name === "AbortError")
              throw new DOMException("Cancelled", "AbortError");
            unit.status = "failed";
            unit.reason = (error as Error).message.slice(0, 200);
            publish();
            if (!options.continueOnError) throw error;
          } finally {
            page?.cleanup();
          }
        }
        result = output.join("");
      } finally {
        signal?.removeEventListener("abort", cancel);
        await task.destroy();
      }
    } else if (/\.docx$/i.test(file.name)) {
      const buffer = await file.arrayBuffer();
      const { unzipSync } = await import("fflate");
      let expanded = 0,
        entries = 0;
      unzipSync(new Uint8Array(buffer), {
        filter(entry) {
          if (++entries > 2000 || (expanded += entry.originalSize) > 30000000)
            throw Error("Expanded document is too large.");
          return false;
        },
      });
      const mammoth = await import("mammoth");
      const { value } = await mammoth.convertToHtml({ arrayBuffer: buffer });
      const doc = new DOMParser().parseFromString(value, "text/html");
      const text = Array.from(
        doc.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li"),
      )
        .map(
          (el) =>
            (/^H[1-6]$/.test(el.tagName)
              ? "#".repeat(+el.tagName[1]) + " "
              : "") + el.textContent,
        )
        .join("\n\n");
      result = accept(text, report.units[0]);
    } else if (/\.(txt|md)$/i.test(file.name))
      result = accept(await file.text(), report.units[0]);
    else throw Error("Use PDF, DOCX, TXT or Markdown.");
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    if (report.truncated)
      status(
        "Extraction reached its character limit. Open Processing coverage to review omitted content.",
      );
    emitReceipt({
      id: receipt,
      operation: "Local document extraction",
      destination: "local",
      status: "completed",
      characters: result.length,
      storage: "Source and coverage in tab memory; no provider upload",
    });
    publish();
    return result;
  } catch (error) {
    const cancelled = signal?.aborted || (error as Error).name === "AbortError";
    for (const unit of report.units)
      if (unit.status === "pending") {
        unit.status = cancelled ? "cancelled" : "skipped";
        unit.reason = cancelled
          ? "Extraction cancelled"
          : "Stopped before this unit";
      }
    if (report.units.length === 1 && report.units[0].number === 0) {
      report.units[0].status = cancelled ? "cancelled" : "failed";
      report.units[0].reason = (error as Error).message.slice(0, 200);
    }
    publish();
    emitReceipt({
      id: receipt,
      operation: "Local document extraction",
      destination: "local",
      status: cancelled ? "cancelled" : "failed",
      characters: report.characters,
      storage: "No provider upload; inspect Processing coverage",
    });
    if (cancelled) throw new DOMException("Extraction cancelled", "AbortError");
    throw error;
  }
}
export function documentSections(text: string) {
  const headings = Array.from(text.matchAll(/^#{1,6}\s+(.+)$/gm));
  if (headings.length)
    return headings.map((m, i) => ({
      title: m[1],
      start: m.index!,
      end: headings[i + 1]?.index ?? text.length,
    }));
  let offset = 0;
  return text
    .split(/\n\s*\n/)
    .filter((s) => s.trim())
    .map((value, i) => {
      const start = text.indexOf(value, offset);
      offset = start + value.length;
      return {
        title: `Section ${i + 1}: ${value.trim().slice(0, 50)}`,
        start,
        end: offset,
      };
    });
}
export function currentSentence(text: string, position: number) {
  const before = text.slice(0, position);
  const start = Math.max(
    before.lastIndexOf(". ") + 2,
    before.lastIndexOf("! ") + 2,
    before.lastIndexOf("? ") + 2,
    0,
  );
  const match = /[.!?](?:\s|$)/.exec(text.slice(position));
  return text.slice(
    start,
    match ? position + match.index + 1 : Math.min(text.length, position + 500),
  );
}
