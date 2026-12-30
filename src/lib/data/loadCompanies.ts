import "server-only";

import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  EXPECTED_RECORD_COUNT,
  validateCompaniesFromCsv,
} from "@/lib/data/validateCompanies";
import type {
  DataIntegrityReport,
  ValidatedCompaniesResult,
} from "@/types/company";

export const DEFAULT_COMPANIES_CSV_PATH = path.join(
  process.cwd(),
  "data",
  "companies.csv",
);

export class CompaniesDataError extends Error {
  readonly report: DataIntegrityReport | null;

  constructor(message: string, report: DataIntegrityReport | null = null) {
    super(message);
    this.name = "CompaniesDataError";
    this.report = report;
  }
}

export interface LoadCompaniesOptions {
  filePath?: string;
  /** Expected number of records. Defaults to 600. Pass null to skip count enforcement. */
  expectedRowCount?: number | null;
  /** Skip in-memory mtime cache. */
  bypassCache?: boolean;
}

interface CacheEntry {
  mtimeMs: number;
  expectedRowCount: number | null;
  result: ValidatedCompaniesResult;
}

const datasetCache = new Map<string, CacheEntry>();

function formatValidationErrorSummary(report: DataIntegrityReport): string {
  const preview = report.errors.slice(0, 10).map((issue) => {
    const location = issue.row === null ? "dataset" : `row ${issue.row}`;
    return `- [${location}] (${issue.field}) ${issue.message}`;
  });
  const remaining = report.errors.length - preview.length;
  const suffix =
    remaining > 0 ? `\n- ...and ${remaining} more validation error(s).` : "";

  return (
    [
      `Company dataset validation failed with ${report.errors.length} error(s) across ${report.total_rows_loaded} loaded row(s) (${report.total_rejected_rows} rejected).`,
      ...preview,
    ].join("\n") + suffix
  );
}

function readAndValidate(
  csvPath: string,
  expectedRowCount: number | null,
  bypassCache: boolean,
  isDefaultPath: boolean,
): ValidatedCompaniesResult {
  let mtimeMs: number;
  try {
    mtimeMs = isDefaultPath
      ? statSync(DEFAULT_COMPANIES_CSV_PATH).mtimeMs
      : statSync(/*turbopackIgnore: true*/ csvPath).mtimeMs;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new CompaniesDataError(
      `Unable to access companies CSV at "${csvPath}": ${reason}`,
    );
  }

  if (!bypassCache) {
    const cached = datasetCache.get(csvPath);
    if (
      cached &&
      cached.mtimeMs === mtimeMs &&
      cached.expectedRowCount === expectedRowCount
    ) {
      return cached.result;
    }
  }

  let csvContent: string;
  try {
    csvContent = isDefaultPath
      ? readFileSync(DEFAULT_COMPANIES_CSV_PATH, "utf8")
      : readFileSync(/*turbopackIgnore: true*/ csvPath, "utf8");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new CompaniesDataError(
      `Unable to read companies CSV at "${csvPath}": ${reason}`,
    );
  }

  const result = validateCompaniesFromCsv(csvContent, { expectedRowCount });

  if (!result.report.is_valid) {
    throw new CompaniesDataError(
      formatValidationErrorSummary(result.report),
      result.report,
    );
  }

  datasetCache.set(csvPath, {
    mtimeMs,
    expectedRowCount,
    result,
  });

  return result;
}

/**
 * Server-only loader for data/companies.csv.
 * Fails loudly with row-level details if the file is missing, unreadable,
 * malformed, or fails validation.
 */
export function loadCompanies(
  options: LoadCompaniesOptions = {},
): ValidatedCompaniesResult {
  const expectedRowCount =
    options.expectedRowCount === undefined
      ? EXPECTED_RECORD_COUNT
      : options.expectedRowCount;
  const bypassCache = options.bypassCache ?? false;

  if (options.filePath === undefined) {
    return readAndValidate(
      DEFAULT_COMPANIES_CSV_PATH,
      expectedRowCount,
      bypassCache,
      true,
    );
  }

  const resolvedPath = path.resolve(/*turbopackIgnore: true*/ options.filePath);
  return readAndValidate(resolvedPath, expectedRowCount, bypassCache, false);
}
