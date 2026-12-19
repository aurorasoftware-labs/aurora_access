import { useState } from "react";
export default function PageReview() {
  const [status, setStatus] = useState("");
  const [findings, setFindings] = useState<
    { id: string; impact: string | null; help: string; targets: string[] }[]
  >([]);
  const [metrics, setMetrics] = useState<unknown>(null);
  async function review() {
    setStatus("Checking this rendered page…");
    try {
      const axe = (await import("axe-core")).default;
      const report = await axe.run(
        { exclude: [["#aurora-page-review"]] },
        {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
          },
        },
      );
      setFindings(
        report.violations.map((v) => ({
          id: v.id,
          impact: v.impact ?? null,
          help: v.help,
          targets: v.nodes.map((n) => n.target.join(" ")),
        })),
      );
      const timing = performance.getEntriesByType("navigation")[0] as
        PerformanceNavigationTiming | undefined;
      setMetrics({
        route: location.pathname,
        viewportWidth: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
        domContentLoadedMs: timing
          ? Math.round(timing.domContentLoadedEventEnd - timing.startTime)
          : null,
        loadMs: timing
          ? Math.round(timing.loadEventEnd - timing.startTime)
          : null,
        scope:
          "Current browser navigation only; not a Lighthouse score or field-performance result",
      });
      setStatus(
        `${report.violations.length} automated rule violations; ${report.incomplete.length} manual-review checks. No compliance certification implied.`,
      );
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  return (
    <section id="aurora-page-review" className="panel">
      <h2>Release review</h2>
      <p>
        This optional review panel checks the current page and reports actual
        navigation timing. Remove ?review=1 from the URL to hide it.
      </p>
      <button onClick={review}>Review this page</button>
      <p role="status">{status}</p>
      <pre className="output">
        {metrics ? JSON.stringify({ metrics, findings }, null, 2) : ""}
      </pre>
    </section>
  );
}
