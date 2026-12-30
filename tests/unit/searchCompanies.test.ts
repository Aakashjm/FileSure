import { describe, expect, it } from "vitest";
import { loadCompanies } from "@/lib/data/loadCompanies";
import {
  createCompanySearchIndex,
  searchCompaniesWithIndex,
} from "@/lib/search/searchCompanies";

const { companies } = loadCompanies({ bypassCache: true });
const index = createCompanySearchIndex(companies);

describe("searchCompanies integration (600-company dataset)", () => {
  it("indexes all 600 unique company numbers with zero merges", () => {
    expect(companies).toHaveLength(600);
    expect(index.byCin.size).toBe(600);
  });

  it("retrieves 100% of records by exact CIN without mutating source records", () => {
    for (const company of companies) {
      const outcome = searchCompaniesWithIndex(index, company.company_number);
      expect(outcome.kind).toBe("success");
      if (outcome.kind === "success") {
        expect(outcome.totalMatches).toBe(1);
        expect(outcome.results[0]?.matchReason).toBe("exact_cin");
        expect(outcome.results[0]?.confidence).toBe("Exact");
        expect(outcome.results[0]?.fuseScore).toBeNull();
        expect(outcome.results[0]?.company).toEqual(company);
      }
    }
  });

  it("retrieves 100% of records by exact current name", () => {
    for (const company of companies) {
      const outcome = searchCompaniesWithIndex(index, company.name);
      expect(outcome.kind).toBe("success");
      if (outcome.kind === "success") {
        const hit = outcome.results.find(
          (r) => r.company.company_number === company.company_number,
        );
        expect(hit, `Missing current-name hit for ${company.company_number}`).toBeDefined();
        expect(hit?.matchReason).toBe("exact_current_name");
        expect(hit?.company).toEqual(company);
      }
    }
  }, 90000);

  it("retrieves 100% of populated former-name records", () => {
    const withOldName = companies.filter((c) => c.old_name !== null);
    expect(withOldName).toHaveLength(90);

    for (const company of withOldName) {
      const outcome = searchCompaniesWithIndex(index, company.old_name);
      expect(outcome.kind).toBe("success");
      if (outcome.kind === "success") {
        const hit = outcome.results.find(
          (r) => r.company.company_number === company.company_number,
        );
        expect(hit, `Missing former-name hit for ${company.company_number}`).toBeDefined();
        expect(["exact_current_name", "exact_former_name"]).toContain(
          hit?.matchReason,
        );
      }
    }
  });

  it("always returns exact current-name and exact former-name matches together", () => {
    const outcome = searchCompaniesWithIndex(
      index,
      "Harbourly Electricals Private Limited",
    );
    expect(outcome.kind).toBe("success");
    if (outcome.kind === "success") {
      const top3 = outcome.results.slice(0, 3);
      expect(top3.map((r) => [r.company.company_number, r.matchReason])).toEqual([
        ["U78609RJ2019PTC145210", "exact_current_name"],
        ["U80635KL2019PTC169733", "exact_former_name"],
        ["U16488TG1997PTC100685", "exact_former_name"],
      ]);
    }
  });

  it("handles non-existent valid 21-char CIN safely without Did You Mean", () => {
    const outcome = searchCompaniesWithIndex(index, "U99999MH2020PTC999999");
    expect(outcome.kind).toBe("empty");
    expect(outcome.didYouMean).toBeNull();
  });

  it("accepts canonical valid state filter", () => {
    const outcome = searchCompaniesWithIndex(
      index,
      "Manthan Logistics Private Limited",
      { state: "Telangana" },
    );
    expect(outcome.kind).toBe("success");
    if (outcome.kind === "success") {
      expect(outcome.appliedFilters.state).toBe("Telangana");
      expect(outcome.results.every((r) => r.company.state === "Telangana")).toBe(
        true,
      );
    }
  });

  it("accepts case-insensitive valid state filter and canonicalizes it", () => {
    const outcome = searchCompaniesWithIndex(
      index,
      "Devgiri Chemicals Private Limited",
      { state: "  tamil nadu  " },
    );
    expect(outcome.kind).toBe("success");
    if (outcome.kind === "success") {
      expect(outcome.appliedFilters.state).toBe("Tamil Nadu");
      expect(outcome.results.every((r) => r.company.state === "Tamil Nadu")).toBe(
        true,
      );
    }
  });

  it("returns controlled validation_error on invalid filter inputs", () => {
    const unknownState = searchCompaniesWithIndex(index, "Bluepeak", {
      state: "Atlantis",
    });
    expect(unknownState.kind).toBe("validation_error");
    if (unknownState.kind === "validation_error") {
      expect(unknownState.code).toBe("INVALID_FILTER");
      expect(unknownState.message).toContain("State filter");
    }

    const emptyStringState = searchCompaniesWithIndex(index, "Bluepeak", {
      state: "",
    });
    expect(emptyStringState.kind).toBe("validation_error");
    if (emptyStringState.kind === "validation_error") {
      expect(emptyStringState.code).toBe("INVALID_FILTER");
    }

    const whitespaceState = searchCompaniesWithIndex(index, "Bluepeak", {
      state: "   ",
    });
    expect(whitespaceState.kind).toBe("validation_error");
    if (whitespaceState.kind === "validation_error") {
      expect(whitespaceState.code).toBe("INVALID_FILTER");
    }

    const badStatus = searchCompaniesWithIndex(index, "Bluepeak", {
      status: "Dissolved",
    });
    expect(badStatus.kind).toBe("validation_error");
    if (badStatus.kind === "validation_error") {
      expect(badStatus.code).toBe("INVALID_FILTER");
    }
  });

  it("suppresses Did You Mean when an exact match exists but filters exclude it", () => {
    const outcome = searchCompaniesWithIndex(index, "Bluepeak Infra India Limited", {
      state: "Kerala",
    });
    expect(outcome.kind).toBe("empty");
    expect(outcome.didYouMean).toBeNull();
  });

  it("produces deterministic ordering across repeated runs", () => {
    const run1 = searchCompaniesWithIndex(index, "Kaveriya Trading Private Limited");
    const run2 = searchCompaniesWithIndex(index, "Kaveriya Trading Private Limited");
    expect(run1.kind).toBe("success");
    expect(run2.kind).toBe("success");
    if (run1.kind === "success" && run2.kind === "success") {
      expect(run1.results.map((r) => r.company.company_number)).toEqual(
        run2.results.map((r) => r.company.company_number),
      );
    }
  });

  it("returns empty with no unrelated Did You Mean for gibberish", () => {
    const outcome = searchCompaniesWithIndex(index, "zxqvjklwqp mnbvcxz");
    expect(outcome.kind).toBe("empty");
    expect(outcome.didYouMean).toBeNull();
  });
});
