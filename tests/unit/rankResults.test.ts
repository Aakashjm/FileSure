import { describe, expect, it } from "vitest";
import { createSearchResultItem } from "@/lib/search/matchHelpers";
import { rankSearchResults } from "@/lib/search/rankResults";
import type { CompanyRecord } from "@/types/company";

function makeCompany(overrides: Partial<CompanyRecord>): CompanyRecord {
  return {
    company_number: "U10000MH2010PTC100001",
    name: "Sample Private Limited",
    old_name: null,
    state: "Maharashtra",
    incorporated: "2010-01-01",
    status: "Active",
    paid_up_capital_inr: 1000000,
    ...overrides,
  };
}

describe("rankSearchResults", () => {
  it("enforces full 7-level match priority order", () => {
    const items = [
      createSearchResultItem({
        company: makeCompany({ company_number: "U10000MH2010PTC100007" }),
        matchReason: "possible_former_name",
        fuseScore: 0.35,
        matchedText: "Old",
      }),
      createSearchResultItem({
        company: makeCompany({ company_number: "U10000MH2010PTC100006" }),
        matchReason: "possible_current_name",
        fuseScore: 0.35,
        matchedText: "Cur",
      }),
      createSearchResultItem({
        company: makeCompany({ company_number: "U10000MH2010PTC100005" }),
        matchReason: "strong_former_name_fuzzy",
        fuseScore: 0.15,
        matchedText: "Old",
      }),
      createSearchResultItem({
        company: makeCompany({ company_number: "U10000MH2010PTC100004" }),
        matchReason: "strong_current_name_fuzzy",
        fuseScore: 0.15,
        matchedText: "Cur",
      }),
      createSearchResultItem({
        company: makeCompany({ company_number: "U10000MH2010PTC100003" }),
        matchReason: "exact_former_name",
        fuseScore: null,
        matchedText: "Old",
      }),
      createSearchResultItem({
        company: makeCompany({ company_number: "U10000MH2010PTC100002" }),
        matchReason: "exact_current_name",
        fuseScore: null,
        matchedText: "Cur",
      }),
      createSearchResultItem({
        company: makeCompany({ company_number: "U10000MH2010PTC100001" }),
        matchReason: "exact_cin",
        fuseScore: null,
        matchedText: "U10000MH2010PTC100001",
      }),
    ];

    const ranked = rankSearchResults(items);
    expect(ranked.map((r) => r.matchReason)).toEqual([
      "exact_cin",
      "exact_current_name",
      "exact_former_name",
      "strong_current_name_fuzzy",
      "strong_former_name_fuzzy",
      "possible_current_name",
      "possible_former_name",
    ]);
  });

  it("breaks ties by Fuse score, Active status, newest incorporated date, and company_number ascending", () => {
    const items = [
      createSearchResultItem({
        company: makeCompany({
          company_number: "U10000MH2020PTC100009",
          status: "Strike Off",
          incorporated: "2020-01-01",
        }),
        matchReason: "exact_current_name",
        fuseScore: null,
        matchedText: "A",
      }),
      createSearchResultItem({
        company: makeCompany({
          company_number: "U10000MH2015PTC100005",
          status: "Active",
          incorporated: "2015-06-01",
        }),
        matchReason: "exact_current_name",
        fuseScore: null,
        matchedText: "A",
      }),
      createSearchResultItem({
        company: makeCompany({
          company_number: "U10000MH2015PTC100002",
          status: "Active",
          incorporated: "2015-06-01",
        }),
        matchReason: "exact_current_name",
        fuseScore: null,
        matchedText: "A",
      }),
      createSearchResultItem({
        company: makeCompany({
          company_number: "U10000MH2018PTC100003",
          status: "Active",
          incorporated: "2018-06-01",
        }),
        matchReason: "exact_current_name",
        fuseScore: null,
        matchedText: "A",
      }),
    ];

    const ranked = rankSearchResults(items);
    expect(ranked.map((r) => r.company.company_number)).toEqual([
      "U10000MH2018PTC100003",
      "U10000MH2015PTC100002",
      "U10000MH2015PTC100005",
      "U10000MH2020PTC100009",
    ]);
  });

  it("does not mutate the input array", () => {
    const items = [
      createSearchResultItem({
        company: makeCompany({ company_number: "U2" }),
        matchReason: "exact_former_name",
        fuseScore: null,
        matchedText: "Old",
      }),
      createSearchResultItem({
        company: makeCompany({ company_number: "U1" }),
        matchReason: "exact_current_name",
        fuseScore: null,
        matchedText: "Cur",
      }),
    ];
    const ranked = rankSearchResults(items);
    expect(items[0]?.company.company_number).toBe("U2");
    expect(ranked[0]?.company.company_number).toBe("U1");
  });
});
