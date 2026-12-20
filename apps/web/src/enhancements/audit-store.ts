import { z } from "zod";
import type { Finding } from "./audit-utils";
const FindingSchema = z.object({
  severity: z.string().max(100),
  rule: z.string().max(300),
  element: z.string().max(1000),
  fix: z.string().max(2000),
  standard: z.string().max(300),
});
export const ReportSchema = z.object({
  id: z.string().max(80),
  title: z.string().max(200),
  at: z.string().max(80),
  source: z.string().max(2000).optional(),
  findings: z.array(FindingSchema).max(200),
  totalFindings: z.number().int().min(0),
  scope: z.string().max(1000),
});
export type AuditReport = z.infer<typeof ReportSchema>;
export function loadAuditReports(): AuditReport[] {
  try {
    return z
      .array(ReportSchema)
      .max(20)
      .parse(JSON.parse(localStorage.getItem("aurora.audit-reports") || "[]"));
  } catch {
    return [];
  }
}
export function saveAuditReport(
  title: string,
  findings: Finding[],
  source = "",
) {
  const report: AuditReport = {
    id: crypto.randomUUID(),
    title: title.slice(0, 200),
    at: new Date().toISOString(),
    source: source.slice(0, 2000),
    findings: findings.slice(0, 200),
    totalFindings: findings.length,
    scope:
      "Static markup checks only; at most 200 findings are retained per report. Not a WCAG certification.",
  };
  localStorage.setItem(
    "aurora.audit-reports",
    JSON.stringify([...loadAuditReports().slice(-19), report]),
  );
  return report;
}
export function compareReports(before: AuditReport, after: AuditReport) {
  const key = (f: Finding) => f.rule + "::" + f.element;
  const first = new Set(before.findings.map(key)),
    second = new Set(after.findings.map(key));
  return {
    resolved: before.findings.filter((f) => !second.has(key(f))),
    added: after.findings.filter((f) => !first.has(key(f))),
    unchanged: after.findings.filter((f) => first.has(key(f))),
  };
}
