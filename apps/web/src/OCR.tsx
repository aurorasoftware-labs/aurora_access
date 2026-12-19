import { useState } from "react";
export default function OCR({ onText }: { onText: (text: string) => void }) {
  const [status, setStatus] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  async function run() {
    if (!file) return;
    setBusy(true);
    let worker:
      | Awaited<ReturnType<typeof import("tesseract.js").createWorker>>
      | undefined;
    try {
      setStatus("Loading local English OCR engine…");
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker("eng", 1, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr/core",
        langPath: "/ocr/lang",
        logger: (m) =>
          setStatus(m.status + " " + Math.round((m.progress ?? 0) * 100) + "%"),
      });
      const { data } = await worker.recognize(file);
      onText(data.text);
      setStatus("OCR complete. Check extracted text for errors.");
    } catch {
      setStatus(
        "OCR could not load or process this image. Try a clearer scan or use Vision OCR.",
      );
    } finally {
      await worker?.terminate();
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Read a scanned page</h2>
      <p>
        Local English OCR for image pages. No provider upload. Export scanned
        PDF pages as images first.
      </p>
      <label>
        Scanned PNG or JPEG
        <input
          type="file"
          accept="image/png,image/jpeg"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f && f.size <= 5 * 1024 * 1024) setFile(f);
            else setStatus("Choose an image up to 5 MB.");
          }}
        />
      </label>
      <button disabled={!file || busy} onClick={run}>
        Extract text locally
      </button>
      <p role="status">{status}</p>
    </section>
  );
}
