import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { inspectHTML, type Finding } from "./audit-utils";
import {
  compareReports,
  loadAuditReports,
  ReportSchema,
  saveAuditReport,
  type AuditReport,
} from "./audit-store";
import { downloadData } from "./common";
export default function AuditTools({ path }: { path: string }) {
  const [reports, setReports] = useState(loadAuditReports);
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [urls, setUrls] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [results, setResults] = useState<
    { url: string; findings?: Finding[]; error?: string; truncated?: boolean }[]
  >([]);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!consent) abort.current?.abort();
  }, [consent]);
  async function scan() {
    const chosen = [
      ...new Set(
        urls
          .split(/\n/)
          .map((url) => url.trim())
          .filter(Boolean),
      ),
    ];
    if (chosen.length < 1 || chosen.length > 5) {
      setStatus("Choose one to five public HTTPS URLs, one per line.");
      return;
    }
    setBusy(true);
    abort.current = new AbortController();
    const next: typeof results = [];
    try {
      for (const url of chosen) {
        if (abort.current.signal.aborted) break;
        try {
          const parsed = new URL(url);
          if (
            parsed.protocol !== "https:" ||
            parsed.username ||
            parsed.password ||
            parsed.port
          )
            throw Error(
              "Use a public HTTPS URL without credentials or custom ports.",
            );
          setStatus(`Reviewing page ${next.length + 1}/${chosen.length}…`);
          const response = await fetch("/api/web-html", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: abort.current.signal,
            body: JSON.stringify({ url }),
          });
          const data = await response.json();
          if (!response.ok) throw Error(data.error);
          next.push({
            url,
            findings: inspectHTML(data.html.slice(0, 200000)),
            truncated: data.html.length > 200000,
          });
        } catch (error) {
          next.push({ url, error: (error as Error).message });
        }
        setResults([...next]);
      }
      setStatus(
        abort.current.signal.aborted
          ? "Review cancelled; completed results retained."
          : "Static multi-page review finished. Check manual accessibility separately.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (path === "/audit/site")
    return (
      <>
        <section className="panel">
          <p>
            Review up to five supported public pages. The existing HTTPS host
            allowlist and private-network protections remain in force. These are
            static HTML checks, not a full browser crawl or compliance
            certification.
          </p>
          <label>
            Page URLs, one per line
            <textarea
              value={urls}
              onChange={(e) => setUrls(e.target.value)}
              maxLength={10000}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            Fetch these pages for a static accessibility review. I am permitted
            to access them.
          </label>
          <div className="actions">
            <button disabled={!consent || busy || !urls.trim()} onClick={scan}>
              Review selected pages
            </button>
            {busy && (
              <button onClick={() => abort.current?.abort()}>Cancel</button>
            )}
            <button
              disabled={!results.length}
              onClick={() =>
                downloadData(
                  JSON.stringify(results, null, 2),
                  "aurora-multi-page-audit.json",
                  "application/json",
                )
              }
            >
              Export combined report
            </button>
          </div>
          <p role="status">{status}</p>
        </section>
        {results.map((result, i) => (
          <section className="panel" key={i}>
            <h2>{result.url}</h2>
            {result.error ? (
              <p>{result.error}</p>
            ) : (
              <>
                <p>
                  {result.findings?.length} static findings.{" "}
                  {result.truncated
                    ? "Only the first 200,000 HTML characters were inspected."
                    : ""}
                </p>
                <ul>
                  {result.findings?.slice(0, 30).map((finding, j) => (
                    <li key={j}>
                      {finding.severity}: {finding.rule} — {finding.fix}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => {
                    try {
                      saveAuditReport(result.url, result.findings!, result.url);
                      setStatus(
                        "Report saved on this device for later comparison.",
                      );
                    } catch {
                      setStatus("Could not save the report.");
                    }
                  }}
                >
                  Save this report locally
                </button>
              </>
            )}
          </section>
        ))}
      </>
    );
  const first = reports.find((r) => r.id === before),
    second = reports.find((r) => r.id === after);
  const comparison = first && second ? compareReports(first, second) : null;
  return (
    <>
      <section className="panel">
        <p>
          Reports remain on this device until deleted. Comparison matches the
          rule and affected markup; changed markup can appear as a new finding.
          At most 20 reports and 200 findings per report are retained.
        </p>
        <div className="actions">
          <button onClick={() => setReports(loadAuditReports())}>
            Refresh history
          </button>
          <button
            disabled={!reports.length}
            onClick={() =>
              downloadData(
                JSON.stringify(reports, null, 2),
                "aurora-audit-history.json",
                "application/json",
              )
            }
          >
            Export report history
          </button>
          <label>
            Import report history
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  if (file.size > 2 * 1024 * 1024) throw Error();
                  const imported = z
                    .array(ReportSchema)
                    .max(20)
                    .parse(JSON.parse(await file.text()));
                  localStorage.setItem(
                    "aurora.audit-reports",
                    JSON.stringify(imported),
                  );
                  setReports(imported);
                  setStatus("Imported report history on this device.");
                } catch {
                  setStatus("Choose valid audit-history JSON up to 2 MB.");
                }
              }}
            />
          </label>
        </div>
        <label>
          Earlier report
          <select value={before} onChange={(e) => setBefore(e.target.value)}>
            <option value="">Choose report</option>
            {reports.map((r) => (
              <option value={r.id} key={r.id}>
                {r.title} · {r.at}
              </option>
            ))}
          </select>
        </label>
        <label>
          Later report
          <select value={after} onChange={(e) => setAfter(e.target.value)}>
            <option value="">Choose report</option>
            {reports.map((r) => (
              <option value={r.id} key={r.id}>
                {r.title} · {r.at}
              </option>
            ))}
          </select>
        </label>
        <p role="status">{status}</p>
        {comparison && (
          <>
            <h2>Comparison</h2>
            <p>
              {comparison.resolved.length} resolved in the retained findings ·{" "}
              {comparison.added.length} new · {comparison.unchanged.length}{" "}
              unchanged.
            </p>
            <button
              onClick={() =>
                downloadData(
                  JSON.stringify(
                    { before: first, after: second, comparison },
                    null,
                    2,
                  ),
                  "aurora-audit-comparison.json",
                  "application/json",
                )
              }
            >
              Export comparison
            </button>
          </>
        )}
      </section>
      {reports.map((report: AuditReport) => (
        <article className="panel" key={report.id}>
          <h2>{report.title}</h2>
          <p>
            {report.totalFindings} findings · {report.at}
          </p>
          <p>{report.scope}</p>
          <button
            onClick={() => {
              const next = reports.filter((r) => r.id !== report.id);
              localStorage.setItem(
                "aurora.audit-reports",
                JSON.stringify(next),
              );
              setReports(next);
            }}
          >
            Delete this local report
          </button>
        </article>
      ))}
    </>
  );
}
