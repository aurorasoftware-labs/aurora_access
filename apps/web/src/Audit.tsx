import AxeAudit from "./AxeAudit";
import Contrast from "./Contrast";
import { useState } from "react";
type Finding = {
  severity: string;
  rule: string;
  element: string;
  fix: string;
  standard: string;
};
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
    const doc = new DOMParser().parseFromString(html, "text/html");
    const out: Finding[] = [];
    const add = (
      rule: string,
      el: Element,
      fix: string,
      standard: string,
      severity = "Serious",
    ) =>
      out.push({
        rule,
        element: el.outerHTML.slice(0, 220),
        fix,
        standard,
        severity,
      });
    if (!doc.documentElement.lang)
      add(
        "Missing page language",
        doc.documentElement,
        "Add a valid lang attribute to html.",
        "WCAG 3.1.1",
      );
    if (!doc.title.trim())
      add(
        "Missing document title",
        doc.head,
        "Add a descriptive title.",
        "WCAG 2.4.2",
      );
    doc
      .querySelectorAll("img:not([alt])")
      .forEach((el) =>
        add(
          "Missing alternative text",
          el,
          'Provide meaningful alt text, or alt="" for decorative images.',
          "WCAG 1.1.1",
        ),
      );
    const ids = new Set<string>();
    doc.querySelectorAll("[id]").forEach((el) => {
      if (ids.has(el.id))
        add(
          "Duplicate ID",
          el,
          "Give elements unique IDs; check labels and ARIA references.",
          "HTML validity / manual impact review",
          "Moderate",
        );
      ids.add(el.id);
    });
    doc.querySelectorAll("input,select,textarea").forEach((el) => {
      if (
        el.getAttribute("type") === "hidden" ||
        ["submit", "button", "reset"].includes(el.getAttribute("type") ?? "")
      )
        return;
      const hasLabel =
        el.id &&
        Array.from(doc.querySelectorAll("label")).some(
          (l) => l.htmlFor === el.id,
        );
      if (
        !hasLabel &&
        !el.closest("label") &&
        !el.hasAttribute("aria-label") &&
        !el.hasAttribute("aria-labelledby")
      )
        add(
          "Potentially missing form label",
          el,
          "Add a visible associated label.",
          "WCAG 1.3.1, 3.3.2",
        );
    });
    doc.querySelectorAll("button,a[href]").forEach((el) => {
      if (
        !el.textContent?.trim() &&
        !el.hasAttribute("aria-label") &&
        !el.hasAttribute("aria-labelledby") &&
        !el.querySelector("img[alt]")
      )
        add(
          "Empty interactive element",
          el,
          "Provide a descriptive accessible name.",
          "WCAG 4.1.2, 2.4.4",
        );
    });
    let last = 0;
    doc.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach((el) => {
      const level = +el.tagName[1];
      if (level > last + 1)
        add(
          "Skipped heading level",
          el,
          "Use a logical heading hierarchy.",
          "WCAG 1.3.1",
          "Moderate",
        );
      last = level;
    });
    doc
      .querySelectorAll("[aria-labelledby],[aria-describedby]")
      .forEach((el) => {
        for (const id of (
          (el.getAttribute("aria-labelledby") ?? "") +
          " " +
          (el.getAttribute("aria-describedby") ?? "")
        )
          .trim()
          .split(/\s+/)) {
          if (id && !doc.getElementById(id))
            add(
              "Missing ARIA reference",
              el,
              "Reference an existing element ID.",
              "WCAG 4.1.2",
            );
        }
      });
    doc.querySelectorAll("[tabindex]").forEach((el) => {
      if (+(el.getAttribute("tabindex") ?? 0) > 0)
        add(
          "Positive tabindex",
          el,
          "Use natural document order; review keyboard navigation manually.",
          "WCAG 2.4.3",
          "Moderate",
        );
    });
    setFindings(out);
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
