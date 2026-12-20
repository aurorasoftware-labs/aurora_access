import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { extractDocument, documentSections } from "../documents";
import { useFeatures } from "../enhancements/state";
import { AIAction } from "../advanced/common";
import { useMessage, useObjectURL } from "../advanced/local";
import { selectedPages } from "./core";
import { localOCR } from "../documents";
import { emitReceipt } from "./tracking";
import { useWorkbench } from "./state";
import type { FinishProps } from "./HomeTools";
export default function PrepareTools({
  path,
  text,
  setText,
  setOutput,
  transfer,
}: FinishProps) {
  const { config } = useFeatures();
  const { proof, setProof } = useWorkbench();
  const [file, setFile] = useState<File>();
  const [pages, setPages] = useState("");
  const [source, setSource] = useState(text);
  const [chosen, setChosen] = useState<number[]>(() =>
    documentSections(text)
      .slice(0, 500)
      .map((_, i) => i),
  );
  const [continueErrors, setContinueErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const m = useMessage();
  const imageURL = useObjectURL(proof.file);
  useEffect(() => () => controller.current?.abort(), []);
  function changeSource(value: string) {
    setSource(value);
    setChosen(
      documentSections(value)
        .slice(0, 500)
        .map((_, i) => i),
    );
  }
  const sections = documentSections(source);
  const selected = chosen
    .map((i) =>
      sections[i] ? source.slice(sections[i].start, sections[i].end) : "",
    )
    .filter(Boolean)
    .join("\n\n");
  if (path === "/reader/proofread")
    return (
      <section className="panel">
        <p>
          Compare the source image with local OCR text. Correct the draft before
          reading or processing it. Images and corrections stay in memory unless
          you explicitly save elsewhere.
        </p>
        <label>
          Source PNG, JPEG or WebP
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(e) =>
              m.run(() => {
                const next = e.target.files?.[0];
                if (next) {
                  if (
                    next.size > 5000000 ||
                    !["image/png", "image/jpeg", "image/webp"].includes(
                      next.type,
                    )
                  )
                    throw Error("Choose PNG/JPEG/WebP up to 5 MB.");
                  setProof({ file: next, recognized: "", corrected: "" });
                }
              })
            }
          />
        </label>
        <button
          disabled={!proof.file || busy}
          onClick={() =>
            m.run(async () => {
              setBusy(true);
              controller.current = new AbortController();
              const id = emitReceipt({
                operation: "Local OCR proofreading",
                destination: "local",
                status: "started",
                characters: 0,
                storage: "Image and text in tab memory",
              });
              try {
                const result = await localOCR(
                  proof.file!,
                  m.setMessage,
                  controller.current.signal,
                  config.ocrLanguage,
                );
                setProof({ ...proof, recognized: result, corrected: result });
                emitReceipt({
                  id,
                  operation: "Local OCR proofreading",
                  destination: "local",
                  status: "completed",
                  characters: result.length,
                  storage: "No provider upload; draft in tab memory",
                });
                m.setMessage(
                  "OCR complete. Compare and correct before continuing.",
                );
              } catch (e) {
                emitReceipt({
                  id,
                  operation: "Local OCR proofreading",
                  destination: "local",
                  status:
                    (e as Error).name === "AbortError" ? "cancelled" : "failed",
                  characters: 0,
                  storage: "No provider upload",
                });
                throw e;
              } finally {
                setBusy(false);
              }
            })
          }
        >
          Run local OCR
        </button>
        {busy && (
          <button onClick={() => controller.current?.abort()}>
            Cancel OCR
          </button>
        )}
        <div className="parallel-reader">
          {imageURL && (
            <figure>
              <img
                src={imageURL}
                alt="Source page for proofreading"
                style={{ maxWidth: "100%", maxHeight: 700 }}
              />
              <figcaption>Original image</figcaption>
            </figure>
          )}
          <label>
            Corrected text
            <textarea
              value={proof.corrected}
              maxLength={200000}
              onChange={(e) =>
                setProof({ ...proof, corrected: e.target.value })
              }
            />
          </label>
        </div>
        <details>
          <summary>Original OCR output</summary>
          <p className="output">{proof.recognized}</p>
        </details>
        <button
          disabled={!proof.corrected.trim()}
          onClick={() => transfer(proof.corrected, "reader")}
        >
          Use corrected text in Reader
        </button>
        <button
          disabled={!proof.corrected.trim()}
          onClick={() => transfer(proof.corrected, "simplify")}
        >
          Review in Simplify
        </button>
        <p role="status">{m.message}</p>
      </section>
    );
  return (
    <section className="panel">
      <p>
        Choose PDF page numbers before extraction, or select sections from
        extracted/pasted text. Only your selected text is sent when you
        explicitly start AI processing. PDF page choices also avoid OCR work on
        unselected pages.
      </p>
      <label>
        PDF/DOCX/TXT/Markdown
        <input
          type="file"
          accept=".pdf,.docx,.txt,.md"
          disabled={busy}
          onChange={(e) => setFile(e.target.files?.[0])}
        />
      </label>
      <label>
        PDF pages (blank means all; example 1,3-5)
        <input
          value={pages}
          onChange={(e) => setPages(e.target.value)}
          maxLength={300}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={continueErrors}
          onChange={(e) => setContinueErrors(e.target.checked)}
        />
        Continue extracting other selected pages if one fails
      </label>
      <button
        disabled={!file || busy}
        onClick={() =>
          m.run(async () => {
            setBusy(true);
            controller.current = new AbortController();
            try {
              const extracted = await extractDocument(
                file!,
                m.setMessage,
                controller.current.signal,
                config.ocrLanguage,
                {
                  pages: /\.pdf$/i.test(file!.name)
                    ? selectedPages(pages)
                    : undefined,
                  continueOnError: continueErrors,
                },
              );
              changeSource(extracted);
              m.setMessage(
                "Local extraction ready. Review sections and processing coverage.",
              );
            } finally {
              setBusy(false);
            }
          })
        }
      >
        Extract selected content locally
      </button>
      {busy && (
        <button onClick={() => controller.current?.abort()}>
          Cancel extraction
        </button>
      )}
      <Link to="/documents/coverage">View processing coverage</Link>
      <label>
        Source text or extracted document
        <textarea
          value={source}
          maxLength={200000}
          onChange={(e) => changeSource(e.target.value)}
        />
      </label>
      <button
        onClick={() => setChosen(sections.slice(0, 500).map((_, i) => i))}
      >
        Select all sections
      </button>
      <button onClick={() => setChosen([])}>Clear selection</button>
      <div className="tool-picker">
        {sections.slice(0, 500).map((s, i) => (
          <label key={i}>
            <input
              type="checkbox"
              checked={chosen.includes(i)}
              onChange={(e) =>
                setChosen(
                  e.target.checked
                    ? [...chosen, i].sort((a, b) => a - b)
                    : chosen.filter((v) => v !== i),
                )
              }
            />
            {s.title}
          </label>
        ))}
      </div>
      {sections.length > 500 && (
        <p>
          Only the first 500 sections are selectable here. Use a smaller
          document.
        </p>
      )}
      <h2>Selected content preview</h2>
      <p>
        {selected.length} characters selected. Personal AI requests accept at
        most 40,000 characters.
      </p>
      <p className="output selection-preview">{selected}</p>
      <button disabled={!selected} onClick={() => transfer(selected, "reader")}>
        Use selected text in Reader
      </button>
      <button
        disabled={!selected || selected.length > 40000}
        onClick={() => transfer(selected, "learn")}
      >
        Build a lesson from this selection
      </button>
      {selected.length > 0 && selected.length <= 40000 && (
        <AIAction
          text={selected}
          format="rewrite"
          extra={{ operation: "summary" }}
          label="Summarise only selected content"
          onResult={(value) => {
            setText(selected);
            setOutput(value);
            m.setMessage(
              "Selected content processed. Your result is available in history and sharing tools.",
            );
          }}
        />
      )}
      <p role="status">{m.message}</p>
    </section>
  );
}
