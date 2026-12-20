import { useState } from "react";
import { useWorkbench } from "./state";
import { useFeatures } from "../enhancements/state";
import { subtitles } from "../../../../packages/shared";
import { downloadData } from "../enhancements/common";
import { useMessage } from "../advanced/local";
import { sharingBundle, type BundlePart } from "./exports";
import type { FinishProps } from "./HomeTools";
export default function ExportTools({ path, text, output }: FinishProps) {
  const { lesson, results } = useWorkbench();
  const { timeline, study } = useFeatures();
  const [title, setTitle] = useState("Aurora accessible content");
  const [contentSet, setContentSet] = useState(() =>
    new URLSearchParams(location.search).get("content") === "lesson"
      ? "lesson"
      : "workspace",
  );
  const [include, setInclude] = useState({
    source: true,
    output: true,
    translation: true,
    captions: true,
    study: new URLSearchParams(location.search).get("content") === "lesson",
    docx: true,
  });
  const [busy, setBusy] = useState(false);
  const [size, setSize] = useState(20);
  const [spacing, setSpacing] = useState(1.8);
  const [margin, setMargin] = useState(18);
  const [paper, setPaper] = useState("A4");
  const [font, setFont] = useState("system");
  const [breaks, setBreaks] = useState(false);
  const [printText, setPrintText] = useState(
    output || lesson.simplified || text,
  );
  const m = useMessage();
  const selectedResult = contentSet.startsWith("result:")
    ? results[+contentSet.slice(7)]
    : undefined;
  const source =
    contentSet === "lesson"
      ? lesson.source
      : selectedResult
        ? selectedResult.source
        : text;
  const sourceOutput =
    contentSet === "lesson"
      ? lesson.simplified
      : selectedResult
        ? selectedResult.output
        : output;
  const questions =
    contentSet === "lesson" ? lesson.questions : study.questions;
  const sources = {
    source,
    output: sourceOutput,
    translation:
      contentSet === "lesson"
        ? lesson.translated
        : results.find(
            (r) => r.operation === "translate" && r.source === source,
          )?.output || "",
    study:
      questions
        ?.map(
          (q, i) =>
            `${i + 1}. ${q.question}\n${q.options.map((o, j) => `${j + 1}) ${o}`).join("\n")}\nAnswer: ${q.options[q.correct]}\n${q.explanation}`,
        )
        .join("\n\n") || "",
  };
  if (path === "/export/print")
    return (
      <section className="print-root panel">
        <div className="no-print">
          <p>
            Preview your print layout, then use the browser’s print dialog.
            Paper size and margins can also be overridden there. This does not
            produce a certified accessible PDF.
          </p>
          <label>
            Document title
            <input
              value={title}
              maxLength={150}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Content
            <textarea
              value={printText}
              maxLength={200000}
              onChange={(e) => setPrintText(e.target.value)}
            />
          </label>
          <label>
            Text size: {size}pt
            <input
              type="range"
              min={12}
              max={30}
              value={size}
              onChange={(e) => setSize(+e.target.value)}
            />
          </label>
          <label>
            Line spacing
            <input
              type="range"
              min={1.4}
              max={2.5}
              step={0.1}
              value={spacing}
              onChange={(e) => setSpacing(+e.target.value)}
            />
          </label>
          <label>
            Margins: {margin}mm
            <input
              type="range"
              min={10}
              max={30}
              value={margin}
              onChange={(e) => setMargin(+e.target.value)}
            />
          </label>
          <label>
            Paper
            <select value={paper} onChange={(e) => setPaper(e.target.value)}>
              <option>A4</option>
              <option>Letter</option>
            </select>
          </label>
          <label>
            Font
            <select value={font} onChange={(e) => setFont(e.target.value)}>
              <option value="system">System sans serif</option>
              <option value="serif">Serif</option>
              <option value="mono">Monospace</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={breaks}
              onChange={(e) => setBreaks(e.target.checked)}
            />
            Start each second-level heading on a new page
          </label>
          <button disabled={!printText.trim()} onClick={() => window.print()}>
            Open print dialog
          </button>
        </div>
        <style>{`@media print{@page{size:${paper};margin:${margin}mm}.print-content h2{break-before:${breaks ? "page" : "auto"}}}`}</style>
        <article
          className="print-content"
          style={{
            fontSize: size + "pt",
            lineHeight: spacing,
            fontFamily:
              font === "serif"
                ? "Georgia,serif"
                : font === "mono"
                  ? "Consolas,monospace"
                  : "Arial,sans-serif",
            padding: margin + "mm",
          }}
        >
          <h1>{title}</h1>
          {printText.split("\n").map((line, i) => {
            const h = line.match(/^(#{1,3})\s+(.+)/);
            return h ? (
              h[1].length === 1 ? (
                <h2 key={i}>{h[2]}</h2>
              ) : h[1].length === 2 ? (
                <h3 key={i}>{h[2]}</h3>
              ) : (
                <h4 key={i}>{h[2]}</h4>
              )
            ) : (
              <p key={i}>{line || "\u00a0"}</p>
            );
          })}
        </article>
      </section>
    );
  const parts: BundlePart[] = [];
  for (const key of ["source", "output", "translation", "study"] as const)
    if (include[key] && sources[key])
      parts.push({
        name: key + ".txt",
        heading: {
          source: "Original source",
          output: "Reviewed explanation or current output",
          translation: "Translation",
          study: "Comprehension questions",
        }[key],
        text: sources[key],
      });
  const extras =
    include.captions && timeline.segments.length
      ? [
          { name: "captions.srt", text: subtitles(timeline.segments) },
          { name: "captions.vtt", text: subtitles(timeline.segments, true) },
        ]
      : [];
  return (
    <section className="panel">
      <p>
        Build a ZIP from selected content already available in this tab. It
        includes a readable HTML index, manifest and optional real DOCX. Keys,
        profile data and receipt history are excluded. Check the selected
        source/output previews before sharing.
      </p>
      <label>
        Content set
        <select
          value={contentSet}
          onChange={(e) => {
            setContentSet(e.target.value);
            setInclude({ ...include, study: e.target.value === "lesson" });
          }}
        >
          <option value="workspace">
            Current workspace source and output — review their pairing
          </option>
          <option value="lesson" disabled={!lesson.source}>
            Accessible lesson and its own questions
          </option>
          {results.map((r, i) => (
            <option key={i} value={"result:" + i}>
              Paired AI source/result: {r.operation} ·{" "}
              {new Date(r.at).toLocaleTimeString()}
            </option>
          ))}
        </select>
      </label>
      <p>
        Workspace questions and captions can come from separate tasks. They are
        optional; inspect previews before including them.
      </p>
      <label>
        Package title
        <input
          value={title}
          maxLength={150}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      {(
        [
          "source",
          "output",
          "translation",
          "study",
          "captions",
          "docx",
        ] as const
      ).map((key) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={include[key]}
            onChange={(e) =>
              setInclude({ ...include, [key]: e.target.checked })
            }
          />
          {key === "docx"
            ? "Structured DOCX from selected text parts"
            : key === "captions"
              ? `Original captions (${timeline.segments.length} segments)`
              : `${key} (${sources[key as keyof typeof sources]?.length || 0} characters available)`}
        </label>
      ))}
      <ul>
        {parts.map((p) => (
          <li key={p.name}>
            {p.name} · {p.text.length} characters
            <details>
              <summary>Preview {p.heading}</summary>
              <p className="output">{p.text}</p>
            </details>
          </li>
        ))}
        {extras.map((e) => (
          <li key={e.name}>{e.name}</li>
        ))}
        {include.docx && parts.length > 0 && <li>accessible-document.docx</li>}
      </ul>
      <button
        className="primary"
        disabled={busy || (!parts.length && !extras.length)}
        onClick={() =>
          m.run(async () => {
            setBusy(true);
            try {
              const bytes = await sharingBundle(
                title,
                parts,
                extras,
                include.docx,
              );
              downloadData(
                new Blob([new Uint8Array(bytes)], { type: "application/zip" }),
                "aurora-accessible-content.zip",
              );
              m.setMessage(
                "ZIP downloaded with only the selected available content.",
              );
            } finally {
              setBusy(false);
            }
          })
        }
      >
        {busy ? "Building package…" : "Download accessible sharing bundle"}
      </button>
      <p role="status">{m.message}</p>
    </section>
  );
}
