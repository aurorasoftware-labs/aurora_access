import { useRef, useState } from "react";
import { z } from "zod";
import { Consent, downloadData, useAI, type TextProps } from "./common";
import { useFeatures } from "./state";
import { cloudBookmarks, type Bookmark } from "./cloud";
const glossarySchema = z
  .array(
    z.object({
      id: z.string().max(80),
      term: z.string().min(1).max(100),
      definition: z.string().min(1).max(5000),
    }),
  )
  .max(200);
function glossary() {
  try {
    return glossarySchema.parse(
      JSON.parse(localStorage.getItem("aurora.glossary") || "[]"),
    );
  } catch {
    return [];
  }
}
export default function ReadingTools({
  path,
  text,
  setText,
  transfer,
}: { path: string } & TextProps) {
  const [consent, setConsent] = useState(false);
  const [language, setLanguage] = useState("Hindi");
  const [status, setStatus] = useState("");
  const [position, setPosition] = useState(0);
  const [line, setLine] = useState(0);
  const [mask, setMask] = useState(true);
  const [title, setTitle] = useState("");
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [items, setItems] = useState(glossary);
  const [term, setTerm] = useState("");
  const [definition, setDefinition] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState("");
  const source = useRef<HTMLTextAreaElement>(null);
  const { study, setStudy } = useFeatures();
  const ai = useAI();
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  async function translate() {
    try {
      if (paragraphs.length > 8 || paragraphs.some((p) => p.length > 5000))
        throw Error("Use up to eight paragraphs, each up to 5,000 characters.");
      const next: { original: string; translated: string }[] = [];
      for (const paragraph of paragraphs) {
        next.push({
          original: paragraph,
          translated: await ai.generate(paragraph, "rewrite", {
            operation: "translate",
            language,
          }),
        });
        setStudy((current) => ({ ...current, parallel: [...next] }));
      }
      ai.setStatus(
        "Paragraphs translated in order. Review the translation for accuracy.",
      );
    } catch (error) {
      ai.setStatus((error as Error).message);
    }
  }
  function saveGlossary(next: typeof items) {
    try {
      glossarySchema.parse(next);
      localStorage.setItem("aurora.glossary", JSON.stringify(next));
      setItems(next);
      setStatus(
        "Glossary saved on this device. It remains until you delete it.",
      );
    } catch {
      setStatus(
        "Could not save: check the 200-entry limit and available browser storage.",
      );
    }
  }
  const readingLines =
    text
      .match(/[^.!?\n]+[.!?]?/g)
      ?.map((s) => s.trim())
      .filter(Boolean) || [];
  const current = Math.min(line, Math.max(0, readingLines.length - 1));
  if (path === "/reader/glossary")
    return (
      <>
        <section className="panel">
          <p>
            Your personal definitions are stored on this device only. Exports
            can be moved to another device.
          </p>
          <label>
            Search terms
            <input value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveGlossary([
                ...items.filter((item) => item.id !== editing),
                {
                  id: editing || crypto.randomUUID(),
                  term: term.trim(),
                  definition: definition.trim(),
                },
              ]);
              setTerm("");
              setDefinition("");
              setEditing("");
            }}
          >
            <label>
              Term
              <input
                required
                value={term}
                maxLength={100}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
            <label>
              Your definition
              <textarea
                required
                value={definition}
                maxLength={5000}
                onChange={(e) => setDefinition(e.target.value)}
              />
            </label>
            <button>{editing ? "Update definition" : "Save definition"}</button>
          </form>
          <div className="actions">
            <button
              onClick={() =>
                downloadData(
                  JSON.stringify(items, null, 2),
                  "aurora-personal-glossary.json",
                  "application/json",
                )
              }
            >
              Export glossary
            </button>
            <label>
              Import glossary JSON
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    if (file.size > 1024 * 1024) throw Error("File too large");
                    saveGlossary(
                      glossarySchema.parse(JSON.parse(await file.text())),
                    );
                  } catch {
                    setStatus("Choose a valid glossary JSON file up to 1 MB.");
                  }
                }}
              />
            </label>
          </div>
          <p role="status">{status}</p>
        </section>
        {items
          .filter((item) =>
            `${item.term} ${item.definition}`
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
          .map((item) => (
            <article className="panel" key={item.id}>
              <h2>{item.term}</h2>
              <p className="output">{item.definition}</p>
              <div className="actions">
                <button
                  onClick={() => {
                    setTerm(item.term);
                    setDefinition(item.definition);
                    setEditing(item.id);
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={() =>
                    saveGlossary(items.filter((next) => next.id !== item.id))
                  }
                >
                  Delete definition
                </button>
              </div>
            </article>
          ))}
      </>
    );
  return (
    <>
      <section className="panel">
        <label>
          Reading text
          <textarea
            ref={source}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onSelect={(e) => setPosition(e.currentTarget.selectionStart)}
            maxLength={40000}
          />
        </label>
        {path === "/reader/parallel" && (
          <>
            <label>
              Translate into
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
            <p>
              Up to eight provider requests, one per paragraph, using your key.
              Paragraph alignment is preserved.
            </p>
            <Consent value={consent} onChange={setConsent} />
            <button
              disabled={!consent || ai.busy || !text.trim()}
              onClick={translate}
            >
              Translate paragraphs
            </button>
            {ai.busy && (
              <button onClick={ai.cancel}>Cancel current request</button>
            )}
            <p role="status">{ai.status}</p>
          </>
        )}
        {path === "/reader/bookmarks" && (
          <>
            <label>
              Bookmark title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
              />
            </label>
            <label>
              Reading character position
              <input
                type="number"
                min={0}
                max={text.length}
                value={position}
                onChange={(e) =>
                  setPosition(
                    Math.min(
                      text.length,
                      Math.max(0, e.target.valueAsNumber || 0),
                    ),
                  )
                }
              />
            </label>
            <p>
              Select a position in the text field, then save. Cloud bookmarks
              include the document text and remain until you delete them.
            </p>
            <div className="actions">
              <button
                disabled={!text.trim() || !title.trim()}
                onClick={async () => {
                  try {
                    await cloudBookmarks("save", {
                      id: crypto.randomUUID(),
                      title,
                      text,
                      position,
                      updatedAt: Date.now(),
                    });
                    setBookmarks(await cloudBookmarks("load"));
                    setStatus(
                      "Reading bookmark saved to your private account.",
                    );
                  } catch (e) {
                    setStatus((e as Error).message);
                  }
                }}
              >
                Save bookmark to my account
              </button>
              <button
                onClick={async () => {
                  try {
                    setBookmarks(await cloudBookmarks("load"));
                    setStatus("Private bookmarks loaded.");
                  } catch (e) {
                    setStatus((e as Error).message);
                  }
                }}
              >
                Load my cloud bookmarks
              </button>
            </div>
            <p role="status">{status}</p>
          </>
        )}
      </section>
      {path === "/reader/parallel" &&
        study.parallel?.map((paragraph, i) => (
          <section className="panel parallel-reading" key={i}>
            <div>
              <h2>Original · {i + 1}</h2>
              <p>{paragraph.original}</p>
            </div>
            <div>
              <h2>Translation · {i + 1}</h2>
              <p>{paragraph.translated}</p>
              <button onClick={() => transfer(paragraph.translated, "reader")}>
                Read translation aloud
              </button>
            </div>
          </section>
        ))}
      {path === "/reader/bookmarks" &&
        bookmarks.map((bookmark) => (
          <article className="panel" key={bookmark.id}>
            <h2>{bookmark.title}</h2>
            <p>
              Position {bookmark.position} ·{" "}
              {new Date(bookmark.updatedAt).toLocaleString()}
            </p>
            <div className="actions">
              <button
                onClick={() =>
                  transfer(
                    bookmark.text,
                    `reader?position=${bookmark.position}`,
                  )
                }
              >
                Continue reading
              </button>
              <button
                onClick={async () => {
                  try {
                    await cloudBookmarks("delete", bookmark);
                    setBookmarks(bookmarks.filter((b) => b.id !== bookmark.id));
                    setStatus("Bookmark deleted.");
                  } catch (e) {
                    setStatus((e as Error).message);
                  }
                }}
              >
                Delete cloud bookmark
              </button>
            </div>
          </article>
        ))}
      {path === "/reader/focus" && (
        <section
          className="panel"
          aria-label="Focused reading"
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setLine(Math.min(readingLines.length - 1, current + 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setLine(Math.max(0, current - 1));
            }
          }}
          tabIndex={0}
        >
          <div className="actions">
            <button
              disabled={current === 0}
              onClick={() => setLine(current - 1)}
            >
              Previous sentence
            </button>
            <button
              disabled={current >= readingLines.length - 1}
              onClick={() => setLine(current + 1)}
            >
              Next sentence
            </button>
            <button
              disabled={!readingLines.length}
              onClick={() => {
                window.speechSynthesis.cancel();
                window.speechSynthesis.speak(
                  new SpeechSynthesisUtterance(readingLines[current]),
                );
              }}
            >
              Read this sentence
            </button>
            <label>
              <input
                type="checkbox"
                checked={mask}
                onChange={(e) => setMask(e.target.checked)}
              />
              Dim surrounding sentences
            </label>
          </div>
          <p role="status">
            Sentence {readingLines.length ? current + 1 : 0} of{" "}
            {readingLines.length}. Focus this panel and use Up/Down arrows.
          </p>
          {readingLines.map((sentence, i) => (
            <p
              key={i}
              className={i === current ? "reading-ruler-current" : ""}
              style={{ opacity: mask && i !== current ? 0.35 : 1 }}
            >
              {sentence}
            </p>
          ))}
        </section>
      )}
    </>
  );
}
