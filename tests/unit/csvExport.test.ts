import Papa from "papaparse";
import { describe, expect, it } from "vitest";
import {
  CSV_EXPORT_HEADERS,
  buildExportFilename,
  escapeCsvCell,
  neutralizeCsvFormula,
  serializeCompaniesToCsv,
} from "@/lib/export/csvExport";
import type { CompanyRecord } from "@/types/company";

describe("CSV export & formula-injection protection", () => {
  it("neutralizes all four dangerous formula prefixes (=, +, -, @) without mutating inputs", () => {
    expect(neutralizeCsvFormula("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(neutralizeCsvFormula("+1234")).toBe("'+1234");
    expect(neutralizeCsvFormula("-cmd|' /C calc'!A0")).toBe("'-cmd|' /C calc'!A0");
    expect(neutralizeCsvFormula("@IMPORTXML(1)")).toBe("'@IMPORTXML(1)");
    expect(neutralizeCsvFormula("  =1+1")).toBe("'  =1+1");
    expect(neutralizeCsvFormula("Alpha - Beta Pvt Ltd")).toBe("Alpha - Beta Pvt Ltd");
    expect(neutralizeCsvFormula("A+B Foods")).toBe("A+B Foods");
  });

  it("escapes commas, quotes, and newlines per RFC 4180", () => {
    expect(escapeCsvCell("Alpha, Beta")).toBe('"Alpha, Beta"');
    expect(escapeCsvCell('He said "Hi"')).toBe('"He said ""Hi"""');
    expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
  });

  it("serializes headers, UTF-8 characters, null old_name, and protects malicious synthetic records", () => {
    const records: CompanyRecord[] = [
      {
        company_number: "U10000MH2020PTC100001",
        name: '=HYPERLINK("https://evil.example","Click")',
        old_name: "@SUM(1,2)",
        state: "-Maharashtra",
        incorporated: "2020-01-15",
        status: "Active",
        paid_up_capital_inr: 1500000,
      },
      {
        company_number: "U10000TN2021PTC100002",
        name: 'Kaveri, "South" ₹ Foods\nPrivate Limited',
        old_name: null,
        state: "+Tamil Nadu",
        incorporated: "2021-06-30",
        status: "Amalgamated",
        paid_up_capital_inr: 4200000,
      },
    ];

    const snapshot = structuredClone(records);
    const csv = serializeCompaniesToCsv(records);

    // Original records must NEVER be mutated
    expect(records).toEqual(snapshot);

    const parsed = Papa.parse<string[]>(csv.trimEnd(), { header: false });
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.data[0]).toEqual([...CSV_EXPORT_HEADERS]);
    expect(parsed.data[1]).toEqual([
      "U10000MH2020PTC100001",
      '\'=HYPERLINK("https://evil.example","Click")',
      "'@SUM(1,2)",
      "'-Maharashtra",
      "Active",
      "2020-01-15",
      "1500000",
    ]);
    expect(parsed.data[2]).toEqual([
      "U10000TN2021PTC100002",
      'Kaveri, "South" ₹ Foods\nPrivate Limited',
      "",
      "'+Tamil Nadu",
      "Amalgamated",
      "2021-06-30",
      "4200000",
    ]);
  });

  it("handles empty record lists cleanly with header row only", () => {
    const csv = serializeCompaniesToCsv([]);
    expect(csv).toBe(`${CSV_EXPORT_HEADERS.join(",")}\r\n`);
  });

  it("builds deterministic, safe download filenames", () => {
    expect(buildExportFilename({ date: "2026-12-30" })).toBe(
      "filesure-companies-all-2026-12-30.csv",
    );
    expect(
      buildExportFilename({
        q: "Manthan Logistics!",
        state: "Telangana",
        status: "Active",
        date: "2026-12-30",
      }),
    ).toBe("filesure-companies-manthan-logistics-telangana-active-2026-12-30.csv");
  });
});
