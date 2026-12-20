import { inspectHTML, type Finding } from "./enhancements/audit-utils";
import { saveAuditReport } from "./enhancements/audit-store";
import AxeAudit from "./AxeAudit";
import Contrast from "./Contrast";
import { useState } from "react";

export default function Audit() {
  const [html, setHtml] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  async function loadURL() {
    try {
      setStatus("Fetching a supported public page…");
      const r = await fetch("/api/web-html", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      setHtml(data.html.slice(0, 200000));
      setStatus(
        "Public HTML loaded. Run static or sanitized rendered checks below.",
      );
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  const [findings, setFindings] = useState<Finding[] | null>(null);
  function audit() {
    setFindings(inspectHTML(html));
  }
  return (
    <>
      <div className="page-title">
        <div>
          <div className="eyebrow">AURORA ACCESSIBILITY AUDIT</div>
          <h1>A clearer path to access.</h1>
          <p>
            Static HTML checks. Your markup is parsed locally and never
            executed.
          </p>
        </div>
      </div>
      <section className="panel">
        <label>
          Supported public webpage URL
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        <button disabled={!url} onClick={loadURL}>
          Load webpage HTML
        </button>
        <p role="status">{status}</p>
        <p>
          Supported: Wikipedia language sites, MDN, W3C, Microsoft Learn,
          Firebase, Cloudflare and Google AI documentation. Redirects and access
          restrictions are not bypassed. Rendered checks use a sanitized copy
          and require manual confirmation.
        </p>
      </section>
      <AxeAudit initialHtml={html} />
      <Contrast />
      <section className="panel">
        <label>
          HTML to review
          <textarea
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            maxLength={200000}
          />
        </label>
        <div className="actions">
          <button className="primary" disabled={!html.trim()} onClick={audit}>
            Review HTML
          </button>
          <button
            onClick={() =>
              setHtml(
                '<html><head></head><body><h1>Lesson</h1><h3>Example</h3><img src="diagram.png"><input><button></button></body></html>',
              )
            }
          >
            Load synthetic example
          </button>
        </div>
        <p className="muted">
          Scope: missing alt text, labels, language, title, heading order, empty
          controls, duplicate IDs, ARIA references and positive tabindex.
          Contrast, actual keyboard behaviour, dynamic content and full ARIA
          validity need manual review. This tool does not certify WCAG
          compliance.
        </p>
      </section>
      {findings && (
        <section className="panel">
          <h2>{findings.length} potential findings</h2>
          <p role="status">
            Static analysis completed. Manual review is still required.
          </p>
          {findings.map((f, i) => (
            <article className="finding" key={i}>
              <strong>
                {f.severity} · {f.rule}
              </strong>
              <p>{f.fix}</p>
              <code>{f.element}</code>
              <p className="muted">{f.standard}</p>
            </article>
          ))}
          <button
            onClick={() => {
              try {
                saveAuditReport("HTML audit", findings, url);
                setStatus(
                  "Report saved locally. Open Audit history to compare it.",
                );
              } catch {
                setStatus("Report could not be saved on this device.");
              }
            }}
          >
            Save report on this device
          </button>
          <button
            onClick={() => {
              const blob = new Blob(
                [
                  JSON.stringify(
                    {
                      scope: "Static HTML checks; not a WCAG certification",
                      findings,
                    },
                    null,
                    2,
                  ),
                ],
                { type: "application/json" },
              );
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "aurora-audit.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Download report
          </button>
        </section>
      )}
    </>
  );
}
