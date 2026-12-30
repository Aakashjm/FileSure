import Papa from "papaparse";
import { z } from "zod";
import {
  COMPANY_STATUSES,
  REQUIRED_CSV_HEADERS,
  STATE_TO_CIN_CODE,
  type CinComponents,
  type CinStructuralSummary,
  type CinValidationResult,
  type CompanyRecord,
  type CompanyStatus,
  type DataIntegrityReport,
  type KnownCompanyState,
  type RejectedRow,
  type TelanganaValidationSummary,
  type ValidatedCompaniesResult,
  type ValidationIssue,
} from "@/types/company";

export const EXPECTED_RECORD_COUNT = 600;

export const SYNTHETIC_DATA_NOTICE =
  "Synthetic demo dataset supplied for the FileSure project. Not verified against MCA or any official government registry.";

export const ALLOWED_CIN_COMPANY_TYPE_CODES = [
  "PTC",
  "PLC",
  "OPC",
  "FTC",
  "GOI",
  "SGC",
  "ULT",
  "NPL",
  "GAP",
  "FLC",
  "LLC",
] as const;

const CIN_LENGTH = 21;
const CIN_FORMAT_REGEX = /^([LU])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const UNSIGNED_INT_REGEX = /^\d+$/;
const ALLOWED_COMPANY_TYPE_SET = new Set<string>(ALLOWED_CIN_COMPANY_TYPE_CODES);

export interface ParsedCsvRow {
  /** 1-indexed CSV row number (header row is 1, first data row is 2). */
  rowNumber: number;
  raw: Record<string, string>;
}

export interface ParsedCsvResult {
  headers: string[];
  rows: ParsedCsvRow[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  rawRowCount: number;
}

export interface ValidateCompanyOptions {
  /** Expected number of data records. Pass null to skip count enforcement. Defaults to null in low-level validation. */
  expectedRowCount?: number | null;
}

function hasOuterWhitespace(value: string): boolean {
  return value.length > 0 && value.trim() !== value;
}

export function isValidIsoCalendarDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function getExpectedStateCode(state: string): string | null {
  if (Object.prototype.hasOwnProperty.call(STATE_TO_CIN_CODE, state)) {
    return STATE_TO_CIN_CODE[state as KnownCompanyState];
  }
  return null;
}

/**
 * Validates the 21-character Indian CIN structure and optionally cross-checks
 * state code and incorporation year. Does not claim official MCA verification.
 */
export function validateCinStructure(
  cin: string,
  context?: { state?: string; incorporated?: string },
): CinValidationResult {
  const errors: string[] = [];

  if (cin.length !== CIN_LENGTH) {
    errors.push(
      `CIN must be exactly ${CIN_LENGTH} characters long (received ${cin.length}).`,
    );
  }

  const match = CIN_FORMAT_REGEX.exec(cin);
  if (!match) {
    if (cin.length === CIN_LENGTH) {
      errors.push(
        "CIN must match format [L|U][5 digits][2 uppercase state letters][4-digit year][3 uppercase company type letters][6 digits].",
      );
    }

    return {
      valid: false,
      length: cin.length,
      components: null,
      errors,
      state_code_matches: null,
      expected_state_code: context?.state
        ? getExpectedStateCode(context.state)
        : null,
      year_matches: null,
      expected_year:
        context?.incorporated && ISO_DATE_REGEX.test(context.incorporated)
          ? context.incorporated.slice(0, 4)
          : null,
    };
  }

  const listingStatus = match[1]!;
  const nicCode = match[2]!;
  const stateCode = match[3]!;
  const incorporationYear = match[4]!;
  const companyTypeCode = match[5]!;
  const registrationNumber = match[6]!;

  const components: CinComponents = {
    listing_status: listingStatus,
    nic_code: nicCode,
    state_code: stateCode,
    incorporation_year: incorporationYear,
    company_type_code: companyTypeCode,
    registration_number: registrationNumber,
  };

  if (!ALLOWED_COMPANY_TYPE_SET.has(companyTypeCode)) {
    errors.push(
      `CIN company type code "${companyTypeCode}" is not in allowed codes (${ALLOWED_CIN_COMPANY_TYPE_CODES.join(", ")}).`,
    );
  }

  const numericYear = Number(incorporationYear);
  if (numericYear < 1850 || numericYear > 2100) {
    errors.push(
      `CIN incorporation year "${incorporationYear}" is outside plausible range (1850-2100).`,
    );
  }

  let stateCodeMatches: boolean | null = null;
  let expectedStateCode: string | null = null;
  if (context?.state !== undefined) {
    expectedStateCode = getExpectedStateCode(context.state);
    if (expectedStateCode !== null) {
      stateCodeMatches = stateCode === expectedStateCode;
      if (!stateCodeMatches) {
        if (context.state === "Telangana" && stateCode === "TS") {
          errors.push(
            'Telangana CIN must use state code "TG", not "TS".',
          );
        } else {
          errors.push(
            `CIN state code "${stateCode}" does not match expected code "${expectedStateCode}" for state "${context.state}".`,
          );
        }
      }
    }
  }

  let yearMatches: boolean | null = null;
  let expectedYear: string | null = null;
  if (context?.incorporated !== undefined) {
    const dateMatch = ISO_DATE_REGEX.exec(context.incorporated);
    if (dateMatch && isValidIsoCalendarDate(context.incorporated)) {
      expectedYear = dateMatch[1]!;
      yearMatches = incorporationYear === expectedYear;
      if (!yearMatches) {
        errors.push(
          `CIN incorporation year "${incorporationYear}" does not match incorporation date year "${expectedYear}".`,
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    length: cin.length,
    components,
    errors,
    state_code_matches: stateCodeMatches,
    expected_state_code: expectedStateCode,
    year_matches: yearMatches,
    expected_year: expectedYear,
  };
}

const rawStringField = (fieldName: string) =>
  z
    .string()
    .min(1, `${fieldName} is required and cannot be empty.`)
    .refine(
      (value) => !hasOuterWhitespace(value),
      `${fieldName} contains unexpected leading or trailing whitespace.`,
    );

export const rawCompanyRowSchema = z
  .object({
    company_number: rawStringField("company_number"),
    name: rawStringField("name"),
    old_name: z
      .string()
      .refine(
        (value) => value === "" || !hasOuterWhitespace(value),
        "old_name contains unexpected leading or trailing whitespace.",
      )
      .transform((value): string | null => (value === "" ? null : value)),
    state: rawStringField("state"),
    incorporated: rawStringField("incorporated").refine(
      (value) => isValidIsoCalendarDate(value),
      "incorporated must be a valid calendar date in YYYY-MM-DD format.",
    ),
    status: z.enum(COMPANY_STATUSES, {
      error: `status must be one of: ${COMPANY_STATUSES.join(", ")}.`,
    }),
    paid_up_capital_inr: rawStringField("paid_up_capital_inr")
      .refine(
        (value) => UNSIGNED_INT_REGEX.test(value),
        "paid_up_capital_inr must be a non-negative whole number string containing digits only.",
      )
      .transform((value) => Number(value))
      .refine(
        (value) => Number.isSafeInteger(value) && value >= 0,
        "paid_up_capital_inr must be a valid non-negative safe integer.",
      ),
  })
  .strict();

export const companyRecordSchema = z
  .object({
    company_number: rawStringField("company_number"),
    name: rawStringField("name"),
    old_name: z
      .string()
      .min(1, "old_name must be null or a non-empty string.")
      .refine(
        (value) => !hasOuterWhitespace(value),
        "old_name contains unexpected leading or trailing whitespace.",
      )
      .nullable(),
    state: rawStringField("state"),
    incorporated: rawStringField("incorporated").refine(
      (value) => isValidIsoCalendarDate(value),
      "incorporated must be a valid calendar date in YYYY-MM-DD format.",
    ),
    status: z.enum(COMPANY_STATUSES, {
      error: `status must be one of: ${COMPANY_STATUSES.join(", ")}.`,
    }),
    paid_up_capital_inr: z
      .number()
      .int("paid_up_capital_inr must be an integer.")
      .nonnegative("paid_up_capital_inr cannot be negative.")
      .refine(
        (value) => Number.isSafeInteger(value),
        "paid_up_capital_inr must be a safe integer.",
      ),
  })
  .strict();

function stripSingleTrailingNewline(content: string): string {
  if (content.endsWith("\r\n")) {
    return content.slice(0, -2);
  }
  if (content.endsWith("\n") || content.endsWith("\r")) {
    return content.slice(0, -1);
  }
  return content;
}

/**
 * Parses CSV text using PapaParse in header:false mode so duplicate headers,
 * missing/extra columns, and blank internal lines are never silently dropped
 * or rewritten.
 */
export function parseCompaniesCsv(csvContent: string): ParsedCsvResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  let content = csvContent;
  if (content.startsWith("\uFEFF")) {
    warnings.push({
      row: 1,
      field: "file",
      code: "UTF8_BOM_PRESENT",
      severity: "warning",
      message: "Input CSV starts with a UTF-8 BOM marker.",
    });
    content = content.slice(1);
  }

  content = stripSingleTrailingNewline(content);

  if (content.length === 0) {
    errors.push({
      row: null,
      field: "file",
      code: "EMPTY_CSV",
      severity: "error",
      message: "CSV content is empty.",
    });
    return { headers: [], rows: [], errors, warnings, rawRowCount: 0 };
  }

  const parsed = Papa.parse<string[]>(content, {
    header: false,
    skipEmptyLines: false,
    dynamicTyping: false,
    delimiter: ",",
  });

  for (const parseError of parsed.errors) {
    const csvRow = typeof parseError.row === "number" ? parseError.row + 1 : null;
    errors.push({
      row: csvRow,
      field: "csv",
      code: `CSV_PARSE_${parseError.code.toUpperCase()}`,
      severity: "error",
      message: `CSV parse error (${parseError.type}/${parseError.code}): ${parseError.message}`,
    });
  }

  const allRows = parsed.data;
  const headerRow = allRows[0];
  if (!headerRow || headerRow.length === 0) {
    errors.push({
      row: 1,
      field: "headers",
      code: "MISSING_HEADERS",
      severity: "error",
      message: "CSV header row is missing.",
    });
    return { headers: [], rows: [], errors, warnings, rawRowCount: 0 };
  }

  const headers = headerRow;
  const seenHeaders = new Set<string>();
  const duplicateHeaders = new Set<string>();
  for (const h of headers) {
    if (seenHeaders.has(h)) {
      duplicateHeaders.add(h);
    }
    seenHeaders.add(h);
  }

  for (const dup of duplicateHeaders) {
    errors.push({
      row: 1,
      field: dup,
      code: "DUPLICATE_HEADER",
      severity: "error",
      message: `Duplicate CSV header "${dup}".`,
      value: dup,
    });
  }

  const requiredSet = new Set<string>(REQUIRED_CSV_HEADERS);
  for (const required of REQUIRED_CSV_HEADERS) {
    if (!seenHeaders.has(required)) {
      errors.push({
        row: 1,
        field: required,
        code: "MISSING_REQUIRED_HEADER",
        severity: "error",
        message: `Missing required CSV header "${required}".`,
      });
    }
  }

  for (const header of headers) {
    if (!requiredSet.has(header)) {
      errors.push({
        row: 1,
        field: header,
        code: "UNEXPECTED_HEADER",
        severity: "error",
        message: `Unexpected CSV header "${header}".`,
        value: header,
      });
    }
  }

  const exactOrderMatches =
    headers.length === REQUIRED_CSV_HEADERS.length &&
    REQUIRED_CSV_HEADERS.every((h, idx) => headers[idx] === h);
  if (
    !exactOrderMatches &&
    duplicateHeaders.size === 0 &&
    errors.filter((e) => e.row === 1).length === 0
  ) {
    warnings.push({
      row: 1,
      field: "headers",
      code: "HEADER_ORDER_DIFFERS",
      severity: "warning",
      message: `CSV headers match required columns but differ in order. Found: ${headers.join(", ")}.`,
    });
  }

  const dataRows: ParsedCsvRow[] = [];
  for (let i = 1; i < allRows.length; i += 1) {
    const cells = allRows[i];
    const rowNumber = i + 1;

    if (!cells || (cells.length === 1 && cells[0] === "")) {
      errors.push({
        row: rowNumber,
        field: "row",
        code: "BLANK_ROW",
        severity: "error",
        message: `Row ${rowNumber} is blank.`,
      });
      continue;
    }

    if (cells.length !== headers.length) {
      errors.push({
        row: rowNumber,
        field: "row",
        code: "COLUMN_COUNT_MISMATCH",
        severity: "error",
        message: `Row ${rowNumber} has ${cells.length} column(s), expected ${headers.length}.`,
      });
    }

    const raw: Record<string, string> = {};
    for (let col = 0; col < headers.length; col += 1) {
      const key = headers[col];
      if (key !== undefined && !Object.prototype.hasOwnProperty.call(raw, key)) {
        raw[key] = cells[col] ?? "";
      }
    }

    if (cells.length > headers.length) {
      for (let extra = headers.length; extra < cells.length; extra += 1) {
        raw[`__extra_col_${extra + 1}`] = cells[extra] ?? "";
      }
    }

    dataRows.push({ rowNumber, raw });
  }

  return {
    headers,
    rows: dataRows,
    errors,
    warnings,
    rawRowCount: allRows.length - 1,
  };
}

function incrementCount(record: Record<string, number>, key: string): void {
  record[key] = (record[key] ?? 0) + 1;
}

export function validateCompanyRows(
  rows: ParsedCsvRow[],
  options: ValidateCompanyOptions = {},
  initialErrors: ValidationIssue[] = [],
  initialWarnings: ValidationIssue[] = [],
): ValidatedCompaniesResult {
  const expectedRowCount = options.expectedRowCount ?? null;
  const errors: ValidationIssue[] = [...initialErrors];
  const warnings: ValidationIssue[] = [...initialWarnings];

  const validCompanies: CompanyRecord[] = [];
  const rejectedRows: RejectedRow[] = [];

  const seenCompanyNumbers = new Map<string, number>();
  const duplicateCompanyNumbers = new Set<string>();
  let duplicateCompanyNumberCount = 0;

  const nameCounts = new Map<string, number>();
  const statusDistribution: Record<string, number> = {};
  const stateDistribution: Record<string, number> = {};
  let nullOldNameCount = 0;
  let populatedOldNameCount = 0;
  let minDate: string | null = null;
  let maxDate: string | null = null;
  let minCapital: number | null = null;
  let maxCapital: number | null = null;

  const cinSummary: CinStructuralSummary = {
    total_checked: 0,
    structurally_valid: 0,
    structurally_invalid: 0,
    state_code_mismatches: 0,
    year_mismatches: 0,
    listing_status_distribution: {},
    company_type_distribution: {},
  };

  const telanganaSummary: TelanganaValidationSummary = {
    total_records: 0,
    valid_tg_count: 0,
    ts_code_count: 0,
    other_code_count: 0,
    state_code_distribution: {},
    invalid_rows: [],
  };

  const rowHasPreexistingError = new Set<number>();
  for (const issue of initialErrors) {
    if (issue.row !== null && issue.row >= 2) {
      rowHasPreexistingError.add(issue.row);
    }
  }

  for (const { rowNumber, raw } of rows) {
    const rowIssues: ValidationIssue[] = [];

    if (rowHasPreexistingError.has(rowNumber)) {
      const preexisting = initialErrors.filter((e) => e.row === rowNumber);
      rowIssues.push(...preexisting);
    }

    const cinValue = raw["company_number"] ?? "";
    const stateValue = raw["state"] ?? "";
    const incorporatedValue = raw["incorporated"] ?? "";

    // Track Telangana records across all parsed rows for accurate auditing.
    const isTelanganaRow = stateValue === "Telangana";
    if (isTelanganaRow) {
      telanganaSummary.total_records += 1;
    }

    // Track CIN structure even if another field on the row fails.
    const cinResult = validateCinStructure(cinValue, {
      state: stateValue || undefined,
      incorporated: incorporatedValue || undefined,
    });
    cinSummary.total_checked += 1;

    if (cinResult.components) {
      incrementCount(
        cinSummary.listing_status_distribution,
        cinResult.components.listing_status,
      );
      incrementCount(
        cinSummary.company_type_distribution,
        cinResult.components.company_type_code,
      );

      if (isTelanganaRow) {
        incrementCount(
          telanganaSummary.state_code_distribution,
          cinResult.components.state_code,
        );
        if (cinResult.components.state_code === "TG") {
          telanganaSummary.valid_tg_count += 1;
        } else if (cinResult.components.state_code === "TS") {
          telanganaSummary.ts_code_count += 1;
          telanganaSummary.invalid_rows.push(rowNumber);
        } else {
          telanganaSummary.other_code_count += 1;
          telanganaSummary.invalid_rows.push(rowNumber);
        }
      }
    } else if (isTelanganaRow) {
      telanganaSummary.other_code_count += 1;
      telanganaSummary.invalid_rows.push(rowNumber);
    }

    if (cinResult.state_code_matches === false) {
      cinSummary.state_code_mismatches += 1;
    }
    if (cinResult.year_matches === false) {
      cinSummary.year_mismatches += 1;
    }

    const hasStructureError =
      !cinResult.components ||
      cinResult.length !== CIN_LENGTH ||
      cinResult.errors.some(
        (msg) =>
          !msg.includes("does not match expected code") &&
          !msg.includes("does not match incorporation date year") &&
          !msg.includes('Telangana CIN must use state code "TG"'),
      );

    if (hasStructureError) {
      cinSummary.structurally_invalid += 1;
    } else {
      cinSummary.structurally_valid += 1;
    }

    // Only emit CIN issues directly when company_number is non-empty (empty is already reported by Zod).
    if (cinValue.length > 0 && !cinResult.valid) {
      for (const message of cinResult.errors) {
        const isTelanganaTs =
          isTelanganaRow && message.includes('not "TS"');
        const isStateMismatch = message.includes("CIN state code");
        const isYearMismatch = message.includes("CIN incorporation year");
        const code = isTelanganaTs
          ? "TELANGANA_LEGACY_TS_CODE"
          : isStateMismatch
            ? "CIN_STATE_CODE_MISMATCH"
            : isYearMismatch
              ? "CIN_YEAR_MISMATCH"
              : cinResult.length !== CIN_LENGTH
                ? "CIN_INVALID_LENGTH"
                : "CIN_INVALID_STRUCTURE";

        const issue: ValidationIssue = {
          row: rowNumber,
          field: "company_number",
          code,
          severity: "error",
          message,
          value: cinValue,
        };
        rowIssues.push(issue);
        errors.push(issue);
      }
    }

    // Check Zod schema strictly against the exact 7 required keys.
    const zodResult = rawCompanyRowSchema.safeParse(raw);
    if (!zodResult.success) {
      for (const zIssue of zodResult.error.issues) {
        const field =
          zIssue.path.length > 0 ? String(zIssue.path[0]) : "row";
        const issue: ValidationIssue = {
          row: rowNumber,
          field,
          code: "SCHEMA_VALIDATION_ERROR",
          severity: "error",
          message: zIssue.message,
          value:
            field !== "row" && typeof raw[field] === "string"
              ? raw[field]
              : undefined,
        };
        rowIssues.push(issue);
        errors.push(issue);
      }
    }

    // Check uniqueness on company_number (never treat company name as unique).
    if (cinValue.length > 0) {
      const firstRow = seenCompanyNumbers.get(cinValue);
      if (firstRow !== undefined) {
        duplicateCompanyNumberCount += 1;
        duplicateCompanyNumbers.add(cinValue);
        const dupIssue: ValidationIssue = {
          row: rowNumber,
          field: "company_number",
          code: "DUPLICATE_COMPANY_NUMBER",
          severity: "error",
          message: `Duplicate company_number "${cinValue}" (first seen on row ${firstRow}).`,
          value: cinValue,
        };
        rowIssues.push(dupIssue);
        errors.push(dupIssue);
      } else {
        seenCompanyNumbers.set(cinValue, rowNumber);
      }
    }

    // Cross-check state membership against known mapping.
    if (
      stateValue.length > 0 &&
      !hasOuterWhitespace(stateValue) &&
      getExpectedStateCode(stateValue) === null
    ) {
      warnings.push({
        row: rowNumber,
        field: "state",
        code: "UNMAPPED_STATE",
        severity: "warning",
        message: `State "${stateValue}" is not in the Phase 1 state-to-CIN mapping table; state cross-check skipped.`,
        value: stateValue,
      });
    }

    if (rowIssues.length > 0 || !zodResult.success) {
      rejectedRows.push({
        row: rowNumber,
        raw,
        issues: rowIssues,
      });
      continue;
    }

    const record: CompanyRecord = zodResult.data;
    validCompanies.push(record);

    incrementCount(statusDistribution, record.status as CompanyStatus);
    incrementCount(stateDistribution, record.state);
    nameCounts.set(record.name, (nameCounts.get(record.name) ?? 0) + 1);

    if (record.old_name === null) {
      nullOldNameCount += 1;
    } else {
      populatedOldNameCount += 1;
    }

    if (minDate === null || record.incorporated < minDate) {
      minDate = record.incorporated;
    }
    if (maxDate === null || record.incorporated > maxDate) {
      maxDate = record.incorporated;
    }
    if (minCapital === null || record.paid_up_capital_inr < minCapital) {
      minCapital = record.paid_up_capital_inr;
    }
    if (maxCapital === null || record.paid_up_capital_inr > maxCapital) {
      maxCapital = record.paid_up_capital_inr;
    }
  }

  let duplicateNameGroupCount = 0;
  let duplicateNameRowsCount = 0;
  let duplicateNameExcessOccurrences = 0;
  for (const count of nameCounts.values()) {
    if (count > 1) {
      duplicateNameGroupCount += 1;
      duplicateNameRowsCount += count;
      duplicateNameExcessOccurrences += count - 1;
    }
  }
  if (duplicateNameGroupCount > 0) {
    warnings.push({
      row: null,
      field: "name",
      code: "DUPLICATE_COMPANY_NAMES",
      severity: "warning",
      message: `${duplicateNameRowsCount} record(s) belong to ${duplicateNameGroupCount} repeated exact company name group(s) (${duplicateNameExcessOccurrences} excess occurrence(s) beyond the first). Use company_number as the unique identifier.`,
    });
  }

  const totalRowsLoaded = rows.length;
  const rowCountMatchesExpected =
    expectedRowCount === null ? null : totalRowsLoaded === expectedRowCount;

  if (expectedRowCount !== null && totalRowsLoaded !== expectedRowCount) {
    errors.push({
      row: null,
      field: "dataset",
      code: "ROW_COUNT_MISMATCH",
      severity: "error",
      message: `Expected exactly ${expectedRowCount} company records, but loaded ${totalRowsLoaded}.`,
      value: String(totalRowsLoaded),
    });
  }

  const report: DataIntegrityReport = {
    dataset_notice: SYNTHETIC_DATA_NOTICE,
    expected_row_count: expectedRowCount,
    row_count_matches_expected: rowCountMatchesExpected,
    total_rows_loaded: totalRowsLoaded,
    total_valid_rows: validCompanies.length,
    total_rejected_rows: rejectedRows.length,
    duplicate_company_number_count: duplicateCompanyNumberCount,
    duplicate_company_numbers: Array.from(duplicateCompanyNumbers).sort(),
    null_old_name_count: nullOldNameCount,
    populated_old_name_count: populatedOldNameCount,
    duplicate_name_group_count: duplicateNameGroupCount,
    duplicate_name_rows_count: duplicateNameRowsCount,
    duplicate_name_excess_occurrences: duplicateNameExcessOccurrences,
    status_distribution: statusDistribution,
    state_distribution: stateDistribution,
    incorporation_year_range: {
      min: minDate,
      max: maxDate,
    },
    paid_up_capital_inr_range: {
      min: minCapital,
      max: maxCapital,
    },
    cin_validation: cinSummary,
    telangana_validation: telanganaSummary,
    warnings,
    errors,
    is_valid: errors.length === 0 && rejectedRows.length === 0,
  };

  return {
    companies: validCompanies,
    rejectedRows,
    report,
  };
}

export function validateCompaniesFromCsv(
  csvContent: string,
  options: ValidateCompanyOptions = {},
): ValidatedCompaniesResult {
  const parsed = parseCompaniesCsv(csvContent);
  return validateCompanyRows(
    parsed.rows,
    options,
    parsed.errors,
    parsed.warnings,
  );
}
