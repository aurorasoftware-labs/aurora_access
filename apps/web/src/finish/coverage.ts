import type { Coverage, CoverageUnit } from "./state";
export function planUnits(total: number, pages?: number[]): CoverageUnit[] {
  if (
    pages &&
    (!pages.length ||
      pages.some((n) => !Number.isInteger(n) || n < 1 || n > total))
  )
    throw Error(`This PDF has ${total} pages. Choose existing page numbers.`);
  const selected = pages ? new Set(pages) : null;
  return Array.from({ length: total }, (_, i) => ({
    number: i + 1,
    status: !selected || selected.has(i + 1) ? "pending" : "skipped",
    characters: 0,
    included: 0,
    reason: selected && !selected.has(i + 1) ? "Not selected" : undefined,
  }));
}
export function announceCoverage(report: Coverage) {
  window.dispatchEvent(
    new CustomEvent("aurora-coverage", {
      detail: { ...report, units: report.units.map((u) => ({ ...u })) },
    }),
  );
}
