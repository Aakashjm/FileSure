import { describe, expect, it } from "vitest";
import {
  companyRecordSchema,
  isValidIsoCalendarDate,
  parseCompaniesCsv,
  validateCompaniesFromCsv,
} from "@/lib/data/validateCompanies";

const HEADER =
  "company_number,name,old_name,state,incorporated,status,paid_up_capital_inr";

const VALID_ROW =
  "U63241UP2023PTC100000,Chandika Textiles Private Limited,,Uttar Pradesh,2023-07-22,Strike Off,14200000";

const VALID_ROW_2 =
  "U91543WB1991PTC100411,Quillon Agro India Private Limited,Everline Foods Pvt Ltd,West Bengal,1991-10-04,Active,47400000";

describe("parseCompaniesCsv", () => {
  it("parses valid CSV preserving original values and handling trailing newline", () => {
    const parsed = parseCompaniesCsv(`${HEADER}\n${VALID_ROW}\n${VALID_ROW_2}\n`);

    expect(parsed.errors).toHaveLength(0);
    expect(parsed.warnings).toHaveLength(0);
    expect(parsed.headers).toEqual([
      "company_number",
      "name",
      "old_name",
      "state",
      "incorporated",
      "status",
      "paid_up_capital_inr",
    ]);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0]?.rowNumber).toBe(2);
    expect(parsed.rows[0]?.raw["old_name"]).toBe("");
    expect(parsed.rows[1]?.rowNumber).toBe(3);
    expect(parsed.rows[1]?.raw["old_name"]).toBe("Everline Foods Pvt Ltd");
  });

  it("handles CRLF line endings cleanly", () => {
    const parsed = parseCompaniesCsv(`${HEADER}\r\n${VALID_ROW}\r\n`);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]?.raw["paid_up_capital_inr"]).toBe("14200000");
  });

  it("warns on UTF-8 BOM while still parsing headers accurately", () => {
    const parsed = parseCompaniesCsv(`\uFEFF${HEADER}\n${VALID_ROW}\n`);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.warnings.some((w) => w.code === "UTF8_BOM_PRESENT")).toBe(true);
    expect(parsed.headers[0]).toBe("company_number");
  });

  it("errors on empty CSV content", () => {
    const parsed = parseCompaniesCsv("");
    expect(parsed.errors.some((e) => e.code === "EMPTY_CSV")).toBe(true);
  });

  it("errors on missing required header and unexpected extra header", () => {
    const badHeader =
      "company_number,name,old_name,state,incorporated,status,unexpected_col";
    const parsed = parseCompaniesCsv(`${badHeader}\n${VALID_ROW}\n`);
    expect(
      parsed.errors.some(
        (e) =>
          e.code === "MISSING_REQUIRED_HEADER" &&
          e.field === "paid_up_capital_inr",
      ),
    ).toBe(true);
    expect(
      parsed.errors.some(
        (e) => e.code === "UNEXPECTED_HEADER" && e.field === "unexpected_col",
      ),
    ).toBe(true);
  });

  it("errors on duplicate headers instead of silently renaming them", () => {
    const dupHeader =
      "company_number,name,old_name,state,incorporated,status,paid_up_capital_inr,name";
    const parsed = parseCompaniesCsv(`${dupHeader}\n${VALID_ROW},Extra\n`);
    expect(
      parsed.errors.some(
        (e) => e.code === "DUPLICATE_HEADER" && e.field === "name",
      ),
    ).toBe(true);
  });

  it("warns when required headers are present in a different order", () => {
    const reorderedHeader =
      "name,company_number,old_name,state,incorporated,status,paid_up_capital_inr";
    const reorderedRow =
      "Chandika Textiles Private Limited,U63241UP2023PTC100000,,Uttar Pradesh,2023-07-22,Strike Off,14200000";
    const parsed = parseCompaniesCsv(`${reorderedHeader}\n${reorderedRow}\n`);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.warnings.some((w) => w.code === "HEADER_ORDER_DIFFERS")).toBe(
      true,
    );
    expect(parsed.rows[0]?.raw["company_number"]).toBe("U63241UP2023PTC100000");
  });

  it("reports blank internal rows instead of silently skipping them", () => {
    const parsed = parseCompaniesCsv(`${HEADER}\n${VALID_ROW}\n\n${VALID_ROW_2}\n`);
    expect(
      parsed.errors.some((e) => e.code === "BLANK_ROW" && e.row === 3),
    ).toBe(true);
  });

  it("reports too few and too many columns with exact row numbers", () => {
    const tooFew =
      "U63241UP2023PTC100000,Short Row,,Uttar Pradesh,2023-07-22,Active";
    const tooMany = `${VALID_ROW_2},EXTRA_CELL`;
    const result = validateCompaniesFromCsv(
      `${HEADER}\n${tooFew}\n${tooMany}\n`,
    );

    expect(result.report.is_valid).toBe(false);
    expect(result.report.total_rejected_rows).toBe(2);
    expect(
      result.report.errors.some(
        (e) => e.code === "COLUMN_COUNT_MISMATCH" && e.row === 2,
      ),
    ).toBe(true);
    expect(
      result.report.errors.some(
        (e) => e.code === "COLUMN_COUNT_MISMATCH" && e.row === 3,
      ),
    ).toBe(true);
  });

  it("preserves quoted values containing commas without data loss", () => {
    const quotedRow =
      'U63241UP2023PTC100000,"Alpha, Beta & Co Private Limited","Old, Name Pvt Ltd",Uttar Pradesh,2023-07-22,Active,1000000';
    const result = validateCompaniesFromCsv(`${HEADER}\n${quotedRow}\n`);
    expect(result.report.is_valid).toBe(true);
    expect(result.companies[0]?.name).toBe("Alpha, Beta & Co Private Limited");
    expect(result.companies[0]?.old_name).toBe("Old, Name Pvt Ltd");
  });
});

describe("schema validation", () => {
  it("accepts valid records and converts empty old_name to null", () => {
    const result = validateCompaniesFromCsv(
      `${HEADER}\n${VALID_ROW}\n${VALID_ROW_2}\n`,
      { expectedRowCount: 2 },
    );

    expect(result.report.is_valid).toBe(true);
    expect(result.report.total_rows_loaded).toBe(2);
    expect(result.report.total_valid_rows).toBe(2);
    expect(result.report.total_rejected_rows).toBe(0);
    expect(result.report.null_old_name_count).toBe(1);
    expect(result.report.populated_old_name_count).toBe(1);
    expect(result.companies[0]?.old_name).toBeNull();
    expect(result.companies[1]?.old_name).toBe("Everline Foods Pvt Ltd");
    expect(result.companies[0]?.paid_up_capital_inr).toBe(14200000);
  });

  it("rejects missing required fields and reports row number and field name", () => {
    const cases: Array<{ field: string; row: string }> = [
      {
        field: "company_number",
        row: ",Acme Private Limited,,Uttar Pradesh,2023-07-22,Active,1000000",
      },
      {
        field: "name",
        row: "U63241UP2023PTC100001,,,Uttar Pradesh,2023-07-22,Active,1000000",
      },
      {
        field: "state",
        row: "U63241UP2023PTC100002,Acme Private Limited,,,2023-07-22,Active,1000000",
      },
      {
        field: "incorporated",
        row: "U63241UP2023PTC100003,Acme Private Limited,,Uttar Pradesh,,Active,1000000",
      },
      {
        field: "status",
        row: "U63241UP2023PTC100004,Acme Private Limited,,Uttar Pradesh,2023-07-22,,1000000",
      },
      {
        field: "paid_up_capital_inr",
        row: "U63241UP2023PTC100005,Acme Private Limited,,Uttar Pradesh,2023-07-22,Active,",
      },
    ];

    for (const testCase of cases) {
      const result = validateCompaniesFromCsv(`${HEADER}\n${testCase.row}\n`);
      expect(result.report.is_valid).toBe(false);
      expect(result.report.total_rejected_rows).toBe(1);
      expect(
        result.report.errors.some(
          (e) => e.row === 2 && e.field === testCase.field,
        ),
      ).toBe(true);
    }
  });

  it("rejects unexpected leading or trailing whitespace instead of silently trimming", () => {
    const padded =
      "U63241UP2023PTC100000, Chandika Textiles Private Limited, Old Name Pvt Ltd ,Uttar Pradesh,2023-07-22,Active,14200000";
    const result = validateCompaniesFromCsv(`${HEADER}\n${padded}\n`);
    expect(result.report.is_valid).toBe(false);
    expect(result.report.errors.some((e) => e.field === "name")).toBe(true);
    expect(result.report.errors.some((e) => e.field === "old_name")).toBe(true);
  });

  it("validates ISO calendar dates strictly", () => {
    expect(isValidIsoCalendarDate("2024-02-29")).toBe(true);
    expect(isValidIsoCalendarDate("2023-02-29")).toBe(false);
    expect(isValidIsoCalendarDate("2023-04-31")).toBe(false);
    expect(isValidIsoCalendarDate("2023-13-01")).toBe(false);
    expect(isValidIsoCalendarDate("2023-00-10")).toBe(false);
    expect(isValidIsoCalendarDate("22-07-2023")).toBe(false);
    expect(isValidIsoCalendarDate("2023/07/22")).toBe(false);

    const badDateRow =
      "U63241UP2023PTC100000,Acme Private Limited,,Uttar Pradesh,2023-02-29,Active,1000000";
    const result = validateCompaniesFromCsv(`${HEADER}\n${badDateRow}\n`);
    expect(result.report.is_valid).toBe(false);
    expect(
      result.report.errors.some(
        (e) => e.row === 2 && e.field === "incorporated",
      ),
    ).toBe(true);
  });

  it("rejects invalid and miscased status values", () => {
    for (const badStatus of ["active", "Dissolved", "ACTIVE", "Pending"]) {
      const row = `U63241UP2023PTC100000,Acme Private Limited,,Uttar Pradesh,2023-07-22,${badStatus},1000000`;
      const result = validateCompaniesFromCsv(`${HEADER}\n${row}\n`);
      expect(result.report.is_valid).toBe(false);
      expect(
        result.report.errors.some((e) => e.row === 2 && e.field === "status"),
      ).toBe(true);
    }
  });

  it("rejects invalid numeric paid_up_capital_inr values and accepts 0", () => {
    for (const badCapital of [
      "abc",
      "-500",
      "123.45",
      "1,000,000",
      "₹100000",
      "1e6",
      " 1000",
      "9007199254740993",
    ]) {
      const quoted = badCapital.includes(",") ? `"${badCapital}"` : badCapital;
      const row = `U63241UP2023PTC100000,Acme Private Limited,,Uttar Pradesh,2023-07-22,Active,${quoted}`;
      const result = validateCompaniesFromCsv(`${HEADER}\n${row}\n`);
      expect(result.report.is_valid).toBe(false);
      expect(
        result.report.errors.some(
          (e) => e.row === 2 && e.field === "paid_up_capital_inr",
        ),
      ).toBe(true);
    }

    const zeroRow =
      "U63241UP2023PTC100000,Acme Private Limited,,Uttar Pradesh,2023-07-22,Active,0";
    const okResult = validateCompaniesFromCsv(`${HEADER}\n${zeroRow}\n`);
    expect(okResult.report.is_valid).toBe(true);
    expect(okResult.companies[0]?.paid_up_capital_inr).toBe(0);
  });

  it("detects duplicate company_number values and accounts for all rows", () => {
    const dupRow =
      "U63241UP2023PTC100000,Different Name Private Limited,,Uttar Pradesh,2023-09-10,Active,2000000";
    const result = validateCompaniesFromCsv(
      `${HEADER}\n${VALID_ROW}\n${dupRow}\n`,
    );

    expect(result.report.is_valid).toBe(false);
    expect(result.report.total_rows_loaded).toBe(2);
    expect(result.report.total_valid_rows).toBe(1);
    expect(result.report.total_rejected_rows).toBe(1);
    expect(result.report.duplicate_company_number_count).toBe(1);
    expect(result.report.duplicate_company_numbers).toEqual([
      "U63241UP2023PTC100000",
    ]);
    expect(
      result.report.errors.some(
        (e) => e.row === 3 && e.code === "DUPLICATE_COMPANY_NUMBER",
      ),
    ).toBe(true);
  });

  it("allows duplicate company names with distinct company_number values and emits warning", () => {
    const sameNameRow =
      "U63242UP2023PTC100001,Chandika Textiles Private Limited,,Uttar Pradesh,2023-08-01,Active,900000";
    const result = validateCompaniesFromCsv(
      `${HEADER}\n${VALID_ROW}\n${sameNameRow}\n`,
    );

    expect(result.report.is_valid).toBe(true);
    expect(result.report.duplicate_company_number_count).toBe(0);
    expect(result.report.duplicate_name_group_count).toBe(1);
    expect(result.report.duplicate_name_rows_count).toBe(2);
    expect(result.report.duplicate_name_excess_occurrences).toBe(1);
    const dupNameWarning = result.report.warnings.find(
      (w) => w.code === "DUPLICATE_COMPANY_NAMES",
    );
    expect(dupNameWarning).toBeDefined();
    expect(dupNameWarning?.message).toContain("2 record(s) belong to 1");
    expect(dupNameWarning?.message).toContain("1 excess occurrence(s)");
  });

  it("enforces strict typed companyRecordSchema", () => {
    expect(
      companyRecordSchema.safeParse({
        company_number: "U63241UP2023PTC100000",
        name: "Acme Private Limited",
        old_name: null,
        state: "Uttar Pradesh",
        incorporated: "2023-07-22",
        status: "Active",
        paid_up_capital_inr: 14200000,
      }).success,
    ).toBe(true);

    expect(
      companyRecordSchema.safeParse({
        company_number: "U63241UP2023PTC100000",
        name: "Acme Private Limited",
        old_name: "",
        state: "Uttar Pradesh",
        incorporated: "2023-07-22",
        status: "Active",
        paid_up_capital_inr: 14200000,
      }).success,
    ).toBe(false);
  });

  it("reports row count mismatch when expectedRowCount is set", () => {
    const result = validateCompaniesFromCsv(`${HEADER}\n${VALID_ROW}\n`, {
      expectedRowCount: 600,
    });
    expect(result.report.is_valid).toBe(false);
    expect(result.report.row_count_matches_expected).toBe(false);
    expect(
      result.report.errors.some((e) => e.code === "ROW_COUNT_MISMATCH"),
    ).toBe(true);
  });
});
