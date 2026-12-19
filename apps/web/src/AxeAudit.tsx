import DOMPurify from "dompurify";
import { useRef, useState, useEffect } from "react";
import axe from "axe-core";
export default function AxeAudit({
  initialHtml = "",
}: {
  initialHtml?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(initialHtml);
  useEffect(() => {
    setHtml(initialHtml);
    setReport(null);
  }, [initialHtml]);
  const [report, setReport] = useState<axe.AxeResults | null>(null);
  const [status, setStatus] = useState("");
  async function scan() {
    try {
      setStatus("Analysing rendered markup…");
      const doc = frame.current;
      if (!doc) throw Error("Preview not ready.");
      const result = await axe.run(doc, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
        },
      });
      setReport(result);
      setStatus(
        `${result.violations.length} rule violations, ${result.incomplete.length} checks need manual review.`,
      );
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  useEffect(() => {
    const host = frame.current;
    if (!host) return;
    const root = host.shadowRoot || host.attachShadow({ mode: "open" });
    root.innerHTML = DOMPurify.sanitize(html, {
      FORBID_TAGS: [
        "script",
        "style",
        "iframe",
        "object",
        "embed",
        "link",
        "meta",
        "base",
        "form",
        "svg",
        "math",
        "video",
        "audio",
      ],
      FORBID_ATTR: [
        "src",
        "srcset",
        "href",
        "action",
        "formaction",
        "style",
        "autofocus",
      ],
    });
    root.querySelectorAll("button").forEach((b) => (b.type = "button"));
  }, [html]);
  return (
    <section className="panel">
      <h2>Rendered audit with axe-core</h2>
      <p>
        Scripts, forms, original styles, navigation and external resources are
        stripped from the preview. This can change page behaviour. Automated
        findings do not establish WCAG compliance. Contrast checks reflect the
        sanitized preview, not the original website.
      </p>
      <label>
        HTML markup
        <textarea
          value={html}
          onChange={(e) => {
            setHtml(e.target.value);
            setReport(null);
          }}
          maxLength={200000}
        />
      </label>
      <div
        ref={frame}
        role="region"
        aria-label="Sanitized accessibility audit preview"
        style={{
          width: "100%",
          minHeight: 180,
          border: "1px solid #888",
          padding: 20,
        }}
      />
      <button disabled={!html} onClick={scan}>
        Run axe-core audit
      </button>
      <p role="status">{status}</p>
      {report && (
        <>
          <p>
            {report.passes.length} rules passed within the available preview;
            manual review remains necessary.
          </p>
          {report.violations.map((v) => (
            <article className="finding" key={v.id}>
              <h3>
                {v.impact}: {v.help}
              </h3>
              <p>{v.description}</p>
              <a href={v.helpUrl} target="_blank" rel="noreferrer">
                Standard and remediation guidance
              </a>
              {v.nodes.map((n, i) => (
                <pre className="output" key={i}>
                  {n.html + "\n" + n.failureSummary}
                </pre>
              ))}
            </article>
          ))}
          <button
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([JSON.stringify(report, null, 2)], {
                  type: "application/json",
                }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = "aurora-axe-report.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Download axe report
          </button>
        </>
      )}
    </section>
  );
}
