import { useRef, useState } from "react";
import { Source, Export, AIAction, type AdvancedProps } from "./common";
import { useLocal, useMessage } from "./local";
import { extractDocument } from "../documents";
import { checkDocument, checkMarkup } from "./document-check";
import { useAI, Consent, downloadData } from "../enhancements/common";
import { useFeatures } from "../enhancements/state";
type Annotation = {
  id: string;
  start: number;
  end: number;
  quote: string;
  note: string;
};
type Checkpoint = {
  id: string;
  name: string;
  source: string;
  result: string;
  error?: string;
};
const templates: Record<string, string> = {
  Notes:
    "# Study notes\n\n## Topic\n\nWrite the main idea.\n\n## Key points\n\n- First point\n\n## Questions\n\nWhat would you like to explore?\n",
  Letter:
    "# Letter\n\n## Recipient\n\nName and address\n\n## Subject\n\nClear subject\n\nDear recipient,\n\nWrite your message in short paragraphs.\n\n## Next steps\n\nState the requested action.\n\nSincerely,\nYour name",
  Assignment:
    "# Assignment title\n\n## Introduction\n\nExplain the question.\n\n## Main discussion\n\nUse descriptive headings.\n\n## Conclusion\n\nSummarise the supported findings.\n\n## References\n\nList your sources.",
};
export default function Documents({
  path,
  text,
  setText,
  transfer,
}: AdvancedProps) {
  const [saved, saveSaved] = useLocal<{ text: string; notes: Annotation[] }>(
    "annotations",
    { text: "", notes: [] },
  );
  const [notes, setNotes] = useState<Annotation[]>([]);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [note, setNote] = useState("");
  const [findings, setFindings] = useState<string[]>([]);
  const [template, setTemplate] = useState("Notes");
  const [jobs, saveJobs] = useLocal<Checkpoint[]>("batch-checkpoint", []);
  const [operation, setOperation] = useLocal("batch-operation", "summary");
  const [consent, setConsent] = useState(false);
  const [persist, setPersist] = useState(false);
  const [busy, setBusy] = useState(false);
  const stopped = useRef(false);
  const ai = useAI();
  const m = useMessage();
  const { config } = useFeatures();
  async function resume() {
    setBusy(true);
    stopped.current = false;
    let current = [...jobs];
    try {
      for (const job of current) {
        if (stopped.current) break;
        if (job.result) continue;
        try {
          const result = await ai.generate(job.source, "rewrite", {
            operation,
          });
          if (stopped.current) break;
          current = current.map((j) =>
            j.id === job.id ? { ...j, result, error: undefined } : j,
          );
        } catch (e) {
          current = current.map((j) =>
            j.id === job.id ? { ...j, error: (e as Error).message } : j,
          );
          if (stopped.current) break;
        }
        saveJobs(current);
      }
      m.setMessage("Completed files retained. Resume skips completed results.");
    } finally {
      setBusy(false);
    }
  }
  if (path === "/documents/recovery")
    return (
      <section className="panel">
        <p>
          Checkpoints explicitly store extracted source text and completed
          results on this device. Personal keys are excluded; re-enter them
          after a reload. Resume skips completed files. A request interrupted
          before its result is saved may be charged again if retried.
        </p>
        <label>
          <input
            type="checkbox"
            checked={persist}
            onChange={(e) => setPersist(e.target.checked)}
          />
          Allow a local checkpoint containing these documents
        </label>
        <label>
          Prepare up to 5 files, each 5 MB
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md"
            multiple
            disabled={!persist || busy}
            onChange={(e) =>
              void m.run(async () => {
                const files = Array.from(e.target.files || []);
                if (files.length > 5 || files.some((f) => f.size > 5000000))
                  throw Error("Use up to five files of 5 MB each.");
                setBusy(true);
                try {
                  const result: Checkpoint[] = [];
                  for (const f of files) {
                    const source = await extractDocument(
                      f,
                      m.setMessage,
                      undefined,
                      config.ocrLanguage,
                    );
                    if (source.length > 40000)
                      throw Error(`${f.name} exceeds 40,000 characters.`);
                    result.push({
                      id: crypto.randomUUID(),
                      name: f.name,
                      source,
                      result: "",
                    });
                  }
                  saveJobs(result);
                  m.setMessage("Checkpoint prepared.");
                } finally {
                  setBusy(false);
                }
              })
            }
          />
        </label>
        <label>
          Workflow
          <select
            value={operation}
            disabled={busy || jobs.some((j) => j.result)}
            onChange={(e) => setOperation(e.target.value)}
          >
            <option value="summary">Summarise</option>
            <option value="simplify">Simplify</option>
          </select>
        </label>
        <Consent value={consent} onChange={setConsent} />
        <button
          disabled={!consent || busy || !jobs.length}
          onClick={() => m.run(resume)}
        >
          Resume incomplete files
        </button>
        <button
          disabled={!busy}
          onClick={() => {
            stopped.current = true;
            ai.cancel();
          }}
        >
          Stop after current work
        </button>
        {jobs.map((j) => (
          <article key={j.id}>
            <h2>{j.name}</h2>
            <p>{j.result ? "Completed" : j.error || "Pending"}</p>
            {j.result && <p className="output">{j.result}</p>}
          </article>
        ))}
        <Export value={jobs} />
        <button disabled={busy} onClick={() => saveJobs([])}>
          Remove checkpoint from this device
        </button>
        <p role="status">{m.message || ai.status}</p>
      </section>
    );
  if (path === "/documents/templates")
    return (
      <section className="panel">
        <label>
          Template
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          >
            {Object.keys(templates).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <button
          onClick={() => {
            setText(templates[template]);
            m.setMessage("Template loaded. Edit the text below.");
          }}
        >
          Use template
        </button>
        <Source text={text} setText={setText} />
        <p>
          Use sequential headings, descriptive links and image descriptions.
          Export through the DOCX tool to retain heading styles.
        </p>
        <button onClick={() => transfer(text, "study/export")}>
          Export as structured DOCX
        </button>
        <button onClick={() => downloadData(text, "aurora-template.md")}>
          Download Markdown
        </button>
        <p role="status">{m.message}</p>
      </section>
    );
  if (path === "/documents/check")
    return (
      <section className="panel">
        <p>
          Local checks flag structural issues in DOCX, PDF, HTML and Markdown. A
          clean result is not accessibility certification. Complex layouts,
          reading order and assistive-technology behaviour require manual
          review.
        </p>
        <label>
          Document to check
          <input
            type="file"
            accept=".docx,.pdf,.html,.htm,.md"
            onChange={(e) =>
              m.run(async () => {
                const f = e.target.files?.[0];
                if (f) {
                  setFindings(await checkDocument(f));
                  m.setMessage("Checks completed. Review the findings.");
                }
              })
            }
          />
        </label>
        <Source text={text} setText={setText} />
        <button
          onClick={() => {
            setFindings(checkMarkup(text, true));
            m.setMessage("Markdown text checked.");
          }}
        >
          Check source as Markdown
        </button>
        <ul>
          {findings.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
        <Export value={{ findings }} />
        <p role="status">{m.message}</p>
      </section>
    );
  const pieces: React.ReactNode[] = [];
  let offset = 0;
  for (const n of [...notes].sort((a, b) => a.start - b.start)) {
    if (n.start < offset || text.slice(n.start, n.end) !== n.quote) continue;
    pieces.push(
      text.slice(offset, n.start),
      <mark key={n.id} title={n.note}>
        {n.quote}
      </mark>,
    );
    offset = n.end;
  }
  pieces.push(text.slice(offset));
  return (
    <section className="panel">
      <p>
        Highlights attach to extracted PDF text, rather than the PDF page
        canvas. Save an annotation set explicitly on this device; the original
        PDF is unchanged. Export notes as JSON.
      </p>
      <label>
        Open PDF
        <input
          type="file"
          accept=".pdf"
          onChange={(e) =>
            m.run(async () => {
              const f = e.target.files?.[0];
              if (f) {
                const source = await extractDocument(f, m.setMessage);
                if (source.length > 40000)
                  throw Error("Use an excerpt of 40,000 characters or fewer.");
                setText(source);
                setNotes([]);
              }
            })
          }
        />
      </label>
      <label>
        Select a passage
        <textarea
          value={text}
          maxLength={40000}
          onChange={(e) => {
            setText(e.target.value);
            setNotes([]);
          }}
          onSelect={(e) =>
            setSelection({
              start: e.currentTarget.selectionStart,
              end: e.currentTarget.selectionEnd,
            })
          }
        />
      </label>
      <label>
        Note for selection
        <input
          value={note}
          maxLength={2000}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <button
        disabled={selection.start === selection.end}
        onClick={() => {
          setNotes(
            [
              ...notes,
              {
                ...selection,
                id: crypto.randomUUID(),
                quote: text.slice(selection.start, selection.end),
                note,
              },
            ].slice(-100),
          );
          setNote("");
        }}
      >
        Add highlight and note
      </button>
      <p className="output">{pieces}</p>
      {notes.map((n) => (
        <article key={n.id}>
          <blockquote>{n.quote}</blockquote>
          <label>
            Edit note
            <input
              value={n.note}
              maxLength={2000}
              onChange={(e) =>
                setNotes(
                  notes.map((v) =>
                    v.id === n.id ? { ...v, note: e.target.value } : v,
                  ),
                )
              }
            />
          </label>
          <button onClick={() => setNotes(notes.filter((v) => v.id !== n.id))}>
            Remove annotation
          </button>
        </article>
      ))}
      <button
        onClick={() => {
          saveSaved({ text, notes });
          m.setMessage("Annotated text saved on this device.");
        }}
      >
        Save annotation set on this device
      </button>
      <button
        disabled={!saved.text}
        onClick={() => {
          setText(saved.text);
          setNotes(saved.notes);
        }}
      >
        Load saved annotation set
      </button>
      <Export value={{ text, notes }} />
      <p role="status">{m.message}</p>
    </section>
  );
}
