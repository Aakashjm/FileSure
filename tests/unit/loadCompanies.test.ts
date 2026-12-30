import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  CompaniesDataError,
  DEFAULT_COMPANIES_CSV_PATH,
  loadCompanies,
} from "@/lib/data/loadCompanies";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function createTempCsv(content: string): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "filesure-test-"));
  tempDirs.push(dir);
  const filePath = path.join(dir, "companies.csv");
  writeFileSync(filePath, content, "utf8");
  return filePath;
}

describe("loadCompanies (server dataset)", () => {
  it("keeps companies.csv outside public/", () => {
    expect(existsSync(DEFAULT_COMPANIES_CSV_PATH)).toBe(true);
    expect(
      existsSync(path.join(process.cwd(), "public", "companies.csv")),
    ).toBe(false);
    expect(
      existsSync(path.join(process.cwd(), "public", "data", "companies.csv")),
    ).toBe(false);
  });

  it("loads and validates all 600 supplied records with zero errors", () => {
    const result = loadCompanies({ bypassCache: true });
    const { companies, rejectedRows, report } = result;

    expect(report.is_valid).toBe(true);
    expect(report.expected_row_count).toBe(600);
    expect(report.row_count_matches_expected).toBe(true);
    expect(report.total_rows_loaded).toBe(600);
    expect(report.total_valid_rows).toBe(600);
    expect(report.total_rejected_rows).toBe(0);
    expect(rejectedRows).toHaveLength(0);
    expect(companies).toHaveLength(600);

    expect(report.duplicate_company_number_count).toBe(0);
    expect(report.null_old_name_count).toBe(510);
    expect(report.populated_old_name_count).toBe(90);

    expect(report.duplicate_name_group_count).toBe(132);
    expect(report.duplicate_name_rows_count).toBe(308);
    expect(report.duplicate_name_excess_occurrences).toBe(176);
    const dupNameWarning = report.warnings.find(
      (w) => w.code === "DUPLICATE_COMPANY_NAMES",
    );
    expect(dupNameWarning).toBeDefined();
    expect(dupNameWarning?.message).toContain("308 record(s)");
    expect(dupNameWarning?.message).toContain("132 repeated exact company name group(s)");
    expect(dupNameWarning?.message).toContain("176 excess occurrence(s)");

    expect(report.status_distribution).toEqual({
      Active: 339,
      Amalgamated: 91,
      "Strike Off": 85,
      "Under Liquidation": 85,
    });

    expect(report.state_distribution).toEqual({
      "Uttar Pradesh": 70,
      Delhi: 70,
      Gujarat: 67,
      Rajasthan: 65,
      Karnataka: 62,
      Maharashtra: 60,
      "West Bengal": 57,
      "Tamil Nadu": 52,
      Kerala: 52,
      Telangana: 45,
    });

    expect(report.cin_validation.total_checked).toBe(600);
    expect(report.cin_validation.structurally_valid).toBe(600);
    expect(report.cin_validation.structurally_invalid).toBe(0);
    expect(report.cin_validation.state_code_mismatches).toBe(0);
    expect(report.cin_validation.year_mismatches).toBe(0);

    expect(report.telangana_validation).toEqual({
      total_records: 45,
      valid_tg_count: 45,
      ts_code_count: 0,
      other_code_count: 0,
      state_code_distribution: { TG: 45 },
      invalid_rows: [],
    });
  });

  it("throws CompaniesDataError when the CSV file is missing", () => {
    expect(() =>
      loadCompanies({
        filePath: path.join(os.tmpdir(), "nonexistent-filesure-companies.csv"),
        bypassCache: true,
      }),
    ).toThrowError(CompaniesDataError);
  });

  it("throws CompaniesDataError with row-level details on malformed synthetic CSV", () => {
    const tempFile = createTempCsv(
      [
        "company_number,name,old_name,state,incorporated,status,paid_up_capital_inr",
        "U16488TS1997PTC100685,Broken Telangana Co,,Telangana,1997-10-23,InvalidStatus,notanumber",
      ].join("\n"),
    );

    try {
      loadCompanies({
        filePath: tempFile,
        expectedRowCount: 1,
        bypassCache: true,
      });
      throw new Error("Expected loadCompanies to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(CompaniesDataError);
      const dataError = error as CompaniesDataError;
      expect(dataError.message).toContain("row 2");
      expect(dataError.message).toContain("TG");
      expect(dataError.report?.total_rejected_rows).toBe(1);
    }
  });
});
