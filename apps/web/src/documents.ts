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
export async function extractDocument(
  file: File,
  status: (message: string) => void,
  signal?: AbortSignal,
  language = "eng",
) {
  if (file.size > 5 * 1024 * 1024)
    throw Error("Files must be 5 MB or smaller.");
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).href;
    const task = pdf.getDocument({ data: await file.arrayBuffer() });
    try {
      const document = await task.promise;
      if (document.numPages > 100)
        throw Error("Choose a PDF with 100 pages or fewer.");
      const output: string[] = [];
      let scans = 0;
      for (let i = 1; i <= document.numPages; i++) {
        if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
        status(`Extracting page ${i} of ${document.numPages} locally…`);
        const page = await document.getPage(i);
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
              "Local OCR supports up to 20 scanned pages per document. Split this PDF into smaller files.",
            );
          const viewport = page.getViewport({ scale: 1.5 });
          if (viewport.width * viewport.height > 16000000)
            throw Error("Scanned page is too large to rasterize.");
          const canvas = window.document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({
            canvas,
            canvasContext: canvas.getContext("2d")!,
            viewport,
          }).promise;
          text = await localOCR(canvas, status, signal, language);
          canvas.width = 0;
          canvas.height = 0;
        }
        output.push("# Page " + i + "\n\n" + text);
        page.cleanup();
      }
      return output.join("\n\n").slice(0, 200000);
    } finally {
      await task.destroy();
    }
  }
  if (/\.docx$/i.test(file.name)) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.convertToHtml({
      arrayBuffer: await file.arrayBuffer(),
    });
    const doc = new DOMParser().parseFromString(value, "text/html");
    return Array.from(doc.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li"))
      .map(
        (el) =>
          (/^H[1-6]$/.test(el.tagName)
            ? "#".repeat(+el.tagName[1]) + " "
            : "") + el.textContent,
      )
      .join("\n\n")
      .slice(0, 200000);
  }
  if (/\.(txt|md)$/i.test(file.name))
    return (await file.text()).slice(0, 200000);
  throw Error("Use PDF, DOCX, TXT or Markdown.");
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
