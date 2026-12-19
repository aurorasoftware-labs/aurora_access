import { useState } from "react";
export default function WebReader({
  transfer,
}: {
  transfer: (text: string, to: string) => void;
}) {
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function extract() {
    setBusy(true);
    setStatus("Reading public page…");
    try {
      const r = await fetch((import.meta.env.VITE_API_URL || "") + "/api/web", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      setText(result.text);
      setStatus("Page extracted. Check reading order before playback.");
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-title">
        <div>
          <div className="eyebrow">AURORA WEB READER</div>
          <h1>Less clutter. More understanding.</h1>
          <p>
            Read supported public articles, or paste content from any page you
            may use.
          </p>
        </div>
      </div>
      <section className="panel">
        <p>
          For other sites, use the Aurora browser extension to send selected
          text or the visible article directly to Reader without screenshots.{" "}
          <a
            className="button"
            href="/downloads/aurora-browser-extension.zip"
            download
          >
            Download browser extension
          </a>
        </p>
        <label>
          Or open a saved webpage / text file
          <input
            type="file"
            accept=".html,.htm,.txt,.md"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 2 * 1024 * 1024) {
                setStatus("Choose a file up to 2 MB.");
                return;
              }
              const source = await file.text();
              if (/\.html?$/i.test(file.name)) {
                const doc = new DOMParser().parseFromString(
                  source,
                  "text/html",
                );
                doc
                  .querySelectorAll(
                    "script,style,nav,header,footer,form,iframe,object,embed",
                  )
                  .forEach((node) => node.remove());
                setText(
                  (
                    doc.querySelector("article,main") || doc.body
                  ).textContent?.slice(0, 100000) || "",
                );
              } else setText(source.slice(0, 100000));
              setStatus(
                "File read locally. Review reading order before continuing.",
              );
            }}
          />
        </label>
        <p>
          Supported sources: Wikipedia language sites, MDN, W3C, Microsoft
          Learn, Firebase, Cloudflare and Google AI docs. Only HTTPS pages with
          article/main markup are supported. Authentication, redirects and
          paywalls are not bypassed.
        </p>
        <label>
          Public article URL
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        <button disabled={busy || !url} onClick={extract}>
          Extract article
        </button>
        <p role="status">{status}</p>
        <label>
          Extracted content / paste alternative
          <textarea value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="actions">
          <button disabled={!text} onClick={() => transfer(text, "reader")}>
            Read aloud
          </button>
          <button disabled={!text} onClick={() => transfer(text, "simplify")}>
            Simplify
          </button>
          <button disabled={!text} onClick={() => transfer(text, "translate")}>
            Translate
          </button>
        </div>
      </section>
    </>
  );
}
