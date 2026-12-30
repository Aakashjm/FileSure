import type { CompanyRecord } from "@/types/company";

export const CSV_EXPORT_HEADERS = [
  "Company number",
  "Current name",
  "Former name",
  "State",
  "Status",
  "Incorporation date",
  "Paid-up capital (INR)",
] as const;

const FORMULA_PREFIX_REGEX = /^[\s]*[=+\-@]/;

/**
 * Neutralizes spreadsheet formula-injection payloads on textual fields during
 * CSV serialization only (never mutates source CompanyRecord values).
 * Prefixes values beginning with =, +, -, or @ (even after leading whitespace)
 * with a single quote so spreadsheet applications treat them as literal text.
 */
export function neutralizeCsvFormula(value: string): string {
  if (value.length === 0) return "";
  return FORMULA_PREFIX_REGEX.test(value) ? `'${value}` : value;
}

/**
 * Escapes a single CSV cell according to RFC 4180 rules for commas, quotes,
 * CR, and LF characters.
 */
export function escapeCsvCell(value: string): string {
  if (
    value.includes(",") ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r")
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatTextCell(value: string | null): string {
  if (value === null) return "";
  return escapeCsvCell(neutralizeCsvFormula(value));
}

/**
 * Serializes company records into RFC 4180 UTF-8 CSV text with mandatory
 * formula-injection neutralization on every textual column.
 * Does not mutate the supplied CompanyRecord objects.
 */
export function serializeCompaniesToCsv(
  companies: readonly CompanyRecord[],
): string {
  const lines: string[] = [CSV_EXPORT_HEADERS.map(escapeCsvCell).join(",")];

  for (const company of companies) {
    const row = [
      formatTextCell(company.company_number),
      formatTextCell(company.name),
      formatTextCell(company.old_name),
      formatTextCell(company.state),
      formatTextCell(company.status),
      formatTextCell(company.incorporated),
      escapeCsvCell(String(company.paid_up_capital_inr)),
    ];
    lines.push(row.join(","));
  }

  return `${lines.join("\r\n")}\r\n`;
}

function slugifyPart(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/**
 * Builds a deterministic, filesystem-safe CSV download filename reflecting the
 * exported search and filter context.
 */
export function buildExportFilename(params: {
  q?: string;
  state?: string;
  status?: string;
  date?: string;
}): string {
  const parts = ["filesure-companies"];
  if (params.q && params.q.trim().length > 0) {
    const slug = slugifyPart(params.q);
    if (slug.length > 0) parts.push(slug);
  }
  if (params.state && params.state.trim().length > 0) {
    const slug = slugifyPart(params.state);
    if (slug.length > 0) parts.push(slug);
  }
  if (params.status && params.status.trim().length > 0) {
    const slug = slugifyPart(params.status);
    if (slug.length > 0) parts.push(slug);
  }
  if (parts.length === 1) {
    parts.push("all");
  }
  const dateStamp =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : new Date().toISOString().slice(0, 10);
  parts.push(dateStamp);
  return `${parts.join("-")}.csv`;
}
