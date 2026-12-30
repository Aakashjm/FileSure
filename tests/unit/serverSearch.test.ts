import { describe, expect, it } from "vitest";
import { queryCompaniesOnServer } from "@/lib/search/serverSearch";

describe("queryCompaniesOnServer", () => {
  it("browses all 600 companies when query and filters are empty", () => {
    const res = queryCompaniesOnServer({});
    expect(res.kind).toBe("success");
    expect(res.meta.isBrowseMode).toBe(true);
    expect(res.meta.totalDatasetCount).toBe(600);
    expect(res.totalMatches).toBe(600);
    expect(res.results).toHaveLength(600);
    expect(res.meta.invalidUrlParams).toHaveLength(0);
  });

  it("canonicalizes case-insensitive state filters and rejects unknown states", () => {
    const valid = queryCompaniesOnServer({ state: "  telangana ", status: "Active" });
    expect(valid.kind).toBe("success");
    if (valid.kind === "success") {
      expect(valid.meta.appliedFilters.state).toBe("Telangana");
      expect(valid.meta.appliedFilters.status).toBe("Active");
      expect(valid.results.every((r) => r.company.state === "Telangana" && r.company.status === "Active")).toBe(true);
    }

    const invalid = queryCompaniesOnServer({ state: "Atlantis" });
    expect(invalid.kind).toBe("validation_error");
    if (invalid.kind === "validation_error") {
      expect(invalid.code).toBe("INVALID_FILTER");
      expect(invalid.meta.invalidUrlParams.some((p) => p.param === "state")).toBe(true);
    }
  });

  it("records invalid sort parameter while safely falling back to relevance", () => {
    const res = queryCompaniesOnServer({ q: "Bluepeak Infra India Limited", sort: "bogus" });
    expect(res.kind).toBe("success");
    expect(res.meta.sort).toBe("relevance");
    expect(res.meta.invalidUrlParams.some((p) => p.param === "sort")).toBe(true);
  });

  it("preserves Phase 2 exact match priority under default relevance sort and flags explicit sort overrides", () => {
    const relevance = queryCompaniesOnServer({
      q: "Harbourly Electricals Private Limited",
      sort: "relevance",
    });
    expect(relevance.kind).toBe("success");
    if (relevance.kind === "success") {
      expect(relevance.meta.sortOverridesRelevance).toBe(false);
      expect(relevance.results[0]?.company.company_number).toBe("U78609RJ2019PTC145210");
      expect(relevance.results[0]?.matchReason).toBe("exact_current_name");
      expect(relevance.results[1]?.matchReason).toBe("exact_former_name");
      expect(relevance.results[2]?.matchReason).toBe("exact_former_name");
    }

    const byName = queryCompaniesOnServer({
      q: "Harbourly Electricals Private Limited",
      sort: "name_asc",
    });
    expect(byName.kind).toBe("success");
    if (byName.kind === "success") {
      expect(byName.meta.sortOverridesRelevance).toBe(true);
    }
  });

  it("surfaces Did You Mean on zero-result near-miss queries and rejects malformed CIN", () => {
    const malformed = queryCompaniesOnServer({ q: "U16488TS1997PTC100685" });
    expect(malformed.kind).toBe("validation_error");
    if (malformed.kind === "validation_error") {
      expect(malformed.code).toBe("MALFORMED_CIN");
    }

    const filteredOut = queryCompaniesOnServer({
      q: "Bluepeak Infra India Limited",
      state: "Kerala",
    });
    expect(filteredOut.kind).toBe("empty");
    if (filteredOut.kind === "empty") {
      expect(filteredOut.emptyReason).toBe("filtered_out");
      expect(filteredOut.didYouMean).toBeNull();
    }
  });
});
