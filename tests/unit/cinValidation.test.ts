import { describe, expect, it } from "vitest";
import {
  validateCinStructure,
  validateCompaniesFromCsv,
} from "@/lib/data/validateCompanies";
import { STATE_TO_CIN_CODE } from "@/types/company";

const HEADER =
  "company_number,name,old_name,state,incorporated,status,paid_up_capital_inr";

describe("validateCinStructure", () => {
  it("parses valid 21-character unlisted and listed CINs", () => {
    const unlisted = validateCinStructure("U63241UP2023PTC100000", {
      state: "Uttar Pradesh",
      incorporated: "2023-07-22",
    });
    expect(unlisted.valid).toBe(true);
    expect(unlisted.length).toBe(21);
    expect(unlisted.components).toEqual({
      listing_status: "U",
      nic_code: "63241",
      state_code: "UP",
      incorporation_year: "2023",
      company_type_code: "PTC",
      registration_number: "100000",
    });
    expect(unlisted.state_code_matches).toBe(true);
    expect(unlisted.year_matches).toBe(true);

    const listed = validateCinStructure("L12345MH1995PLC012345", {
      state: "Maharashtra",
      incorporated: "1995-03-15",
    });
    expect(listed.valid).toBe(true);
    expect(listed.components?.listing_status).toBe("L");
    expect(listed.components?.company_type_code).toBe("PLC");
  });

  it("rejects synthetic malformed CIN inputs without touching source CSV", () => {
    const malformedCases = [
      "U63241UP2023PTC10000", // 20 chars (too short)
      "U63241UP2023PTC1000000", // 22 chars (too long)
      "u63241UP2023PTC100000", // lowercase listing status
      "X63241UP2023PTC100000", // invalid listing status
      "U6324AUP2023PTC100000", // non-digit NIC code
      "U63241U12023PTC100000", // numeric char in state code
      "U63241up2023PTC100000", // lowercase state code
      "U63241UP202XPTC100000", // non-digit year
      "U63241UP1799PTC100000", // implausible year
      "U63241UP2023XYZ100000", // unknown company type code
      "U63241UP2023PTC10000A", // non-digit registration number
      " U63241UP2023PTC100000", // leading space
    ];

    for (const cin of malformedCases) {
      const result = validateCinStructure(cin);
      expect(result.valid, `Expected CIN "${cin}" to be invalid`).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  it("validates all 10 state-to-CIN mappings including Telangana TG", () => {
    expect(STATE_TO_CIN_CODE["Telangana"]).toBe("TG");

    let index = 0;
    for (const [state, code] of Object.entries(STATE_TO_CIN_CODE)) {
      const cin = `U12345${code}2018PTC10000${index}`;
      const result = validateCinStructure(cin, {
        state,
        incorporated: "2018-06-15",
      });
      expect(result.valid, `Expected ${state} -> ${code} to pass`).toBe(true);
      expect(result.state_code_matches).toBe(true);
      expect(result.expected_state_code).toBe(code);
      index += 1;
    }
  });

  it("explicitly rejects TS code for Telangana and accepts TG", () => {
    const validTgCsv = `${HEADER}\nU16488TG1997PTC100685,Manthan Logistics Private Limited,,Telangana,1997-10-23,Active,42900000\n`;
    const validResult = validateCompaniesFromCsv(validTgCsv);
    expect(validResult.report.is_valid).toBe(true);
    expect(validResult.report.telangana_validation).toEqual({
      total_records: 1,
      valid_tg_count: 1,
      ts_code_count: 0,
      other_code_count: 0,
      state_code_distribution: { TG: 1 },
      invalid_rows: [],
    });

    const invalidTsCsv = `${HEADER}\nU16488TS1997PTC100685,Manthan Logistics Private Limited,,Telangana,1997-10-23,Active,42900000\n`;
    const invalidResult = validateCompaniesFromCsv(invalidTsCsv);
    expect(invalidResult.report.is_valid).toBe(false);
    expect(invalidResult.report.telangana_validation.total_records).toBe(1);
    expect(invalidResult.report.telangana_validation.valid_tg_count).toBe(0);
    expect(invalidResult.report.telangana_validation.ts_code_count).toBe(1);
    expect(invalidResult.report.telangana_validation.invalid_rows).toEqual([2]);
    expect(
      invalidResult.report.errors.some(
        (e) => e.row === 2 && e.code === "TELANGANA_LEGACY_TS_CODE",
      ),
    ).toBe(true);
  });

  it("detects state-code and incorporation-year cross-check mismatches", () => {
    const mismatchCsv = [
      HEADER,
      "U16488MH2010PTC100685,Mismatch State Private Limited,,Telangana,2010-05-01,Active,1000000",
      "U16488KA2010PTC100686,Mismatch Year Private Limited,,Karnataka,2011-05-01,Active,1000000",
    ].join("\n");

    const result = validateCompaniesFromCsv(mismatchCsv);
    expect(result.report.is_valid).toBe(false);
    expect(result.report.cin_validation.state_code_mismatches).toBe(1);
    expect(result.report.cin_validation.year_mismatches).toBe(1);
    expect(
      result.report.errors.some(
        (e) => e.row === 2 && e.code === "CIN_STATE_CODE_MISMATCH",
      ),
    ).toBe(true);
    expect(
      result.report.errors.some(
        (e) => e.row === 3 && e.code === "CIN_YEAR_MISMATCH",
      ),
    ).toBe(true);
  });

  it("warns without crashing when a state is outside the Phase 1 mapping table", () => {
    const csv = `${HEADER}\nU16488BR2010PTC100685,Unmapped State Private Limited,,Bihar,2010-05-01,Active,1000000\n`;
    const result = validateCompaniesFromCsv(csv);
    expect(result.report.is_valid).toBe(true);
    expect(
      result.report.warnings.some(
        (w) => w.row === 2 && w.code === "UNMAPPED_STATE",
      ),
    ).toBe(true);
  });
});
