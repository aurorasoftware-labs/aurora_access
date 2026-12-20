import { useWorkbench } from "./finish/state";
import { emitReceipt } from "./finish/tracking";
import { useFeatures } from "./enhancements/state";
import { Link } from "react-router-dom";
import { useState } from "react";
export default function OCR({ onText }: { onText: (text: string) => void }) {
  const { config } = useFeatures();
  const { setProof } = useWorkbench();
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
      setStatus("Loading local OCR engine…");
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker(config.ocrLanguage, 1, {
        cacheMethod: "none",
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr/core",
        langPath: "/ocr/lang",
        logger: (m) =>
          setStatus(m.status + " " + Math.round((m.progress ?? 0) * 100) + "%"),
      });
      const { data } = await worker.recognize(file);
      onText(data.text);
      setProof({ file, recognized: data.text, corrected: data.text });
      emitReceipt({
        operation: "Local image OCR",
        destination: "local",
        status: "completed",
        characters: data.text.length,
        storage: "Image/text in tab memory; no provider upload",
      });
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
      <Link className="button" to="/reader/offline-languages">
        Choose OCR language and offline packs
      </Link>
      <p>
        Local OCR for image pages. No provider upload. Scanned PDFs can also be
        opened directly in Reader.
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
      <Link to="/reader/proofread">Compare image and OCR text</Link>
      <p role="status">{status}</p>
    </section>
  );
}
