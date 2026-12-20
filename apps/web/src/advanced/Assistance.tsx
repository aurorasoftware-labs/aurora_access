import { useState } from "react";
import { AIAction, Source, Export, type AdvancedProps } from "./common";
import { downloadData } from "../enhancements/common";
export default function Assistance({
  path,
  text,
  setText,
  transfer,
}: AdvancedProps) {
  const [output, setOutput] = useState("");
  const [citations, setCitations] = useState<{ quote: string }[]>([]);
  const [focus, setFocus] = useState("");
  const [images, setImages] = useState<
    { name: string; url: string; alt: string }[]
  >([]);
  const summary = path === "/study/linked-summary",
    easy = path === "/documents/easy-read",
    form = path === "/assist/forms";
  return (
    <>
      <section className="panel">
        <Source text={text} setText={setText} />
        {form && (
          <p>
            Paste a field label and its help text. The assistant explains the
            wording; it does not fill or submit forms. Avoid including account
            numbers or other private answers.
          </p>
        )}
        {easy && (
          <p>
            Produces short sentences and clear sections. Add your own supporting
            images below and review the wording with your intended reader.
          </p>
        )}
        <AIAction
          text={text}
          format={
            summary
              ? "qa"
              : easy
                ? "easy-read"
                : form
                  ? "form-help"
                  : "meeting-actions"
          }
          extra={
            summary
              ? {
                  question:
                    "Summarise the important points in the source, and cite the exact passages that support them.",
                }
              : {}
          }
          label={
            summary
              ? "Summarise with source links"
              : easy
                ? "Create Easy Read draft"
                : form
                  ? "Explain these fields"
                  : "Extract decisions and action items"
          }
          onResult={(s) => {
            if (summary) {
              const p = JSON.parse(s);
              setOutput(p.answer);
              setCitations(p.citations);
            } else setOutput(s);
          }}
        />
      </section>
      {output && (
        <section className="panel">
          <h2>{summary ? "Source-linked summary" : "Editable draft"}</h2>
          <label>
            Result
            <textarea
              className={easy ? "easy-read" : ""}
              value={output}
              onChange={(e) => setOutput(e.target.value)}
            />
          </label>
          {citations.map((c, i) => (
            <button
              key={i}
              onClick={() => {
                setFocus(c.quote);
                document
                  .getElementById("linked-source")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Source passage {i + 1}: {c.quote.slice(0, 100)}
            </button>
          ))}
          {easy && (
            <>
              <label>
                Optional supporting images (up to 6, 1 MB each)
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []).slice(0, 6);
                    if (files.some((f) => f.size > 1000000)) return;
                    const all = await Promise.all(
                      files.map(
                        (f) =>
                          new Promise<{
                            name: string;
                            url: string;
                            alt: string;
                          }>((resolve) => {
                            const r = new FileReader();
                            r.onload = () =>
                              resolve({
                                name: f.name,
                                url: String(r.result),
                                alt: "",
                              });
                            r.readAsDataURL(f);
                          }),
                      ),
                    );
                    setImages(all);
                  }}
                />
              </label>
              {images.map((image, i) => (
                <figure key={i}>
                  <img
                    src={image.url}
                    alt={image.alt}
                    style={{ maxWidth: 240 }}
                  />
                  <label>
                    Image description
                    <input
                      value={image.alt}
                      onChange={(e) =>
                        setImages(
                          images.map((v, j) =>
                            j === i ? { ...v, alt: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                </figure>
              ))}
            </>
          )}
          <div className="actions">
            <button onClick={() => downloadData(output, "aurora-draft.txt")}>
              Download text
            </button>
            <button onClick={() => transfer(output, "study/export")}>
              Open DOCX export
            </button>
            <Export
              value={{
                text: output,
                images: images.map((i) => ({ alt: i.alt, name: i.name })),
              }}
            />
          </div>
        </section>
      )}
      {summary && (
        <section className="panel" id="linked-source">
          <h2>Original source</h2>
          <p className="output">
            {focus && text.includes(focus) ? (
              <>
                {text.slice(0, text.indexOf(focus))}
                <mark>{focus}</mark>
                {text.slice(text.indexOf(focus) + focus.length)}
              </>
            ) : (
              text
            )}
          </p>
          <p>
            Quotes are checked against the source; review whether they support
            the generated summary.
          </p>
        </section>
      )}
    </>
  );
}
