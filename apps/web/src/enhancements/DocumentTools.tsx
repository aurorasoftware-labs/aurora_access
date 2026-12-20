import { useEffect, useRef, useState } from "react";
import { extractDocument } from "../documents";
import { Consent, downloadData, useAI, type TextProps } from "./common";
import { useFeatures } from "./state";
type Result = { name: string; text: string; error?: string };
async function exportDocx(
  title: string,
  sections: { heading: string; text: string }[],
) {
  const { Document, Paragraph, HeadingLevel, Packer } = await import("docx");
  const children = [
    new Paragraph({ text: title, heading: HeadingLevel.TITLE }),
  ];
  for (const section of sections) {
    children.push(
      new Paragraph({ text: section.heading, heading: HeadingLevel.HEADING_1 }),
    );
    for (const line of section.text.split("\n")) {
      const heading = line.match(/^(#{1,3})\s+(.+)/);
      children.push(
        new Paragraph(
          heading
            ? {
                text: heading[2],
                heading: [
                  HeadingLevel.HEADING_1,
                  HeadingLevel.HEADING_2,
                  HeadingLevel.HEADING_3,
                ][heading[1].length - 1],
              }
            : { text: line },
        ),
      );
    }
  }
  const document = new Document({
    creator: "Aurora Software Labs",
    title,
    description: "Structured study document exported by Aurora Access",
    sections: [{ children }],
  });
  downloadData(await Packer.toBlob(document), "aurora-study.docx");
}
export default function DocumentTools({
  path,
  text,
  setText,
  transfer,
}: { path: string } & TextProps) {
  const { study, config } = useFeatures();
  const [title, setTitle] = useState("Accessible study notes");
  const [includeCards, setIncludeCards] = useState(true);
  const [includeQuiz, setIncludeQuiz] = useState(true);
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [operation, setOperation] = useState("extract");
  const [language, setLanguage] = useState("Hindi");
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [second, setSecond] = useState("");
  const [third, setThird] = useState("");
  const abort = useRef<AbortController | null>(null);
  const ai = useAI();
  useEffect(() => {
    if (!consent && operation !== "extract") {
      abort.current?.abort();
      ai.cancel();
    }
  }, [consent]);
  useEffect(
    () => () => {
      abort.current?.abort();
      ai.cancel();
    },
    [],
  );
  async function batch() {
    setBusy(true);
    setResults([]);
    abort.current = new AbortController();
    const next: Result[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        if (abort.current.signal.aborted) break;
        const file = files[i];
        setStatus(
          `File ${i + 1}/${files.length}: extracting ${file.name} locally…`,
        );
        try {
          const source = await extractDocument(
            file,
            setStatus,
            abort.current.signal,
            config.ocrLanguage,
          );
          if (abort.current.signal.aborted) break;
          const result =
            operation === "extract"
              ? source
              : await ai.generate(
                  source,
                  operation === "glossary" ? "glossary" : "rewrite",
                  {
                    operation:
                      operation === "translate"
                        ? "translate"
                        : operation === "glossary"
                          ? "simplify"
                          : "summary",
                    language,
                  },
                );
          next.push({ name: file.name, text: result });
        } catch (error) {
          next.push({
            name: file.name,
            text: "",
            error: (error as Error).message,
          });
        }
        setResults([...next]);
      }
      setStatus(
        abort.current.signal.aborted
          ? "Batch stopped. Completed results were retained."
          : "Batch completed. Review each result before exporting.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function comparison(kind: "simplify" | "translate") {
    try {
      const result = await ai.generate(text, "rewrite", {
        operation: kind,
        language,
      });
      if (kind === "simplify") setSecond(result);
      else setThird(result);
    } catch (error) {
      ai.setStatus((error as Error).message);
    }
  }
  if (path === "/documents/batch")
    return (
      <>
        <section className="panel">
          <p>
            Choose up to five PDF/DOCX/TXT/MD files, each up to 5 MB. Extraction
            is local. An AI workflow makes up to one provider request per file;
            documents over 40,000 extracted characters require a smaller
            excerpt.
          </p>
          <label>
            Files
            <input
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.md"
              onChange={(e) => {
                const next = Array.from(e.target.files || []);
                if (
                  next.length > 5 ||
                  next.some((file) => file.size > 5 * 1024 * 1024)
                ) {
                  setStatus("Use at most five files, each at most 5 MB.");
                  return;
                }
                setFiles(next);
              }}
            />
          </label>
          <label>
            Workflow
            <select
              value={operation}
              onChange={(e) => setOperation(e.target.value)}
            >
              <option value="extract">Extract text locally</option>
              <option value="summary">Summarise each document</option>
              <option value="glossary">Create each glossary</option>
              <option value="translate">Translate each document</option>
            </select>
          </label>
          {operation === "translate" && (
            <label>
              Target language
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {[
                  "English",
                  "Hindi",
                  "Marathi",
                  "Gujarati",
                  "Tamil",
                  "Telugu",
                  "Bengali",
                ].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          )}
          {operation !== "extract" && (
            <Consent value={consent} onChange={setConsent} />
          )}
          <div className="actions">
            <button
              disabled={
                busy || !files.length || (operation !== "extract" && !consent)
              }
              onClick={batch}
            >
              Process selected files
            </button>
            {busy && (
              <button
                onClick={() => {
                  abort.current?.abort();
                  ai.cancel();
                }}
              >
                Cancel batch
              </button>
            )}
            <button
              disabled={!results.length}
              onClick={() =>
                downloadData(
                  JSON.stringify(results, null, 2),
                  "aurora-batch-results.json",
                  "application/json",
                )
              }
            >
              Export all results
            </button>
            <button
              disabled={!results.some((r) => r.text)}
              onClick={() =>
                exportDocx(
                  "Batch document results",
                  results
                    .filter((r) => r.text)
                    .map((r) => ({ heading: r.name, text: r.text })),
                ).catch((e) => setStatus(e.message))
              }
            >
              Export results as DOCX
            </button>
          </div>
          <p role="status">{status}</p>
        </section>
        {results.map((result, i) => (
          <section className="panel" key={i}>
            <h2>{result.name}</h2>
            {result.error ? (
              <p>{result.error}</p>
            ) : (
              <>
                <p className="output">{result.text}</p>
                <button onClick={() => transfer(result.text, "reader")}>
                  Read this result
                </button>
              </>
            )}
          </section>
        ))}
      </>
    );
  if (path === "/documents/compare")
    return (
      <section className="panel">
        <p>
          Compare versions locally. Generating a simplified or translated
          version is optional and uses your connection after consent.
        </p>
        <div className="compare-reading">
          <label>
            Original
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={40000}
            />
          </label>
          <label>
            Simplified or second version
            <textarea
              value={second}
              onChange={(e) => setSecond(e.target.value)}
            />
          </label>
          <label>
            Translated or third version
            <textarea
              value={third}
              onChange={(e) => setThird(e.target.value)}
            />
          </label>
        </div>
        <label>
          Translation language
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {[
              "English",
              "Hindi",
              "Marathi",
              "Gujarati",
              "Tamil",
              "Telugu",
              "Bengali",
            ].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <Consent value={consent} onChange={setConsent} />
        <div className="actions">
          <button
            disabled={!consent || ai.busy || !text.trim()}
            onClick={() => comparison("simplify")}
          >
            Generate simplified version
          </button>
          <button
            disabled={!consent || ai.busy || !text.trim()}
            onClick={() => comparison("translate")}
          >
            Generate translated version
          </button>
          <button
            onClick={() =>
              downloadData(
                JSON.stringify({ original: text, second, third }, null, 2),
                "aurora-document-comparison.json",
                "application/json",
              )
            }
          >
            Export comparison
          </button>
        </div>
        <p role="status">{ai.status}</p>
      </section>
    );
  const sections = [
    { heading: "Source notes", text },
    ...(includeCards && study.cards
      ? [
          {
            heading: "Flashcards",
            text: study.cards
              .map((c, i) => `${i + 1}. ${c.question}\n${c.answer}`)
              .join("\n\n"),
          },
        ]
      : []),
    ...(includeQuiz && study.questions
      ? [
          {
            heading: "Practice questions",
            text: study.questions
              .map(
                (q, i) =>
                  `${i + 1}. ${q.question}\n${q.options.map((o, j) => `${String.fromCharCode(65 + j)}. ${o}`).join("\n")}\nAnswer: ${q.options[q.correct]}\n${q.explanation}`,
              )
              .join("\n\n"),
          },
        ]
      : []),
  ];
  return (
    <section className="panel">
      <p>
        Create a real DOCX with heading styles and readable paragraphs, plus an
        optional local text export. Review generated study material before
        sharing. This is structured DOCX output, not a claim of certified
        tagged-PDF compliance.
      </p>
      <label>
        Document title
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label>
        Study notes
        <textarea value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label>
        <input
          type="checkbox"
          checked={includeCards}
          onChange={(e) => setIncludeCards(e.target.checked)}
        />
        Include the {study.cards?.length || 0} flashcards in this workspace
      </label>
      <label>
        <input
          type="checkbox"
          checked={includeQuiz}
          onChange={(e) => setIncludeQuiz(e.target.checked)}
        />
        Include the {study.questions?.length || 0} quiz questions and answers
      </label>
      <div className="actions">
        <button
          disabled={!title.trim() || !sections.some((s) => s.text.trim())}
          onClick={() =>
            exportDocx(title, sections)
              .then(() => setStatus("Structured DOCX downloaded."))
              .catch((error) => setStatus(error.message))
          }
        >
          Download structured DOCX
        </button>
        <button
          onClick={() =>
            downloadData(
              title +
                "\n\n" +
                sections.map((s) => s.heading + "\n" + s.text).join("\n\n"),
              "aurora-study.txt",
            )
          }
        >
          Download plain text
        </button>
      </div>
      <p role="status">{status}</p>
    </section>
  );
}
