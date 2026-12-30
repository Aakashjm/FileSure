import { describe, expect, it } from "vitest";
import { loadCompanies } from "@/lib/data/loadCompanies";
import {
  createCompanySearchIndex,
  searchCompaniesWithIndex,
} from "@/lib/search/searchCompanies";
import {
  BENCHMARK_CASES,
  LABELLED_TYPO_CASES,
} from "./benchmarkCases";

const { companies } = loadCompanies({ bypassCache: true });
const index = createCompanySearchIndex(companies);

describe("30-case dataset-grounded benchmark", () => {
  it("contains exactly 30 benchmark cases (5 per category)", () => {
    expect(BENCHMARK_CASES).toHaveLength(30);
    const counts = new Map<string, number>();
    for (const tc of BENCHMARK_CASES) {
      counts.set(tc.category, (counts.get(tc.category) ?? 0) + 1);
    }
    expect(Object.fromEntries(counts)).toEqual({
      exact_current_or_cin: 5,
      former_name: 5,
      fuzzy_or_abbreviation: 5,
      disambiguation: 5,
      combined_filter: 5,
      boundary_or_validation: 5,
    });
  });

  for (const tc of BENCHMARK_CASES) {
    it(`${tc.id}: ${tc.description}`, () => {
      const outcome = searchCompaniesWithIndex(index, tc.query, tc.filters);
      expect(outcome.kind).toBe(tc.expectedKind);

      if (tc.expectedKind === "validation_error" && outcome.kind === "validation_error") {
        if (tc.expectedValidationCode) {
          expect(outcome.code).toBe(tc.expectedValidationCode);
        }
        return;
      }

      if (tc.expectedKind === "success" && outcome.kind === "success") {
        const resultCins = outcome.results.map((r) => r.company.company_number);
        const top1 = outcome.results[0];

        if (tc.expectedTop1) {
          expect(top1?.company.company_number).toBe(tc.expectedTop1);
        }
        if (tc.expectedTop1Reason) {
          expect(top1?.matchReason).toBe(tc.expectedTop1Reason);
        }
        if (tc.expectExpandedQuery) {
          expect(top1?.expandedQueryUsed).toBe(true);
        }
        if (tc.expectedOrderedCins) {
          expect(resultCins.slice(0, tc.expectedOrderedCins.length)).toEqual(
            tc.expectedOrderedCins,
          );
        }
        if (tc.strictCinSet && tc.expectedOrderedCins) {
          expect(resultCins).toEqual(tc.expectedOrderedCins);
        }
        if (tc.mustIncludeCins) {
          for (const cin of tc.mustIncludeCins) {
            expect(resultCins).toContain(cin);
          }
        }
      }
    });
  }

  it("achieves at least 90% top-1 accuracy on the labelled typo benchmark", () => {
    let hits = 0;
    for (const typo of LABELLED_TYPO_CASES) {
      const outcome = searchCompaniesWithIndex(index, typo.query);
      if (
        outcome.kind === "success" &&
        outcome.results[0]?.company.company_number === typo.expectedTop1
      ) {
        hits += 1;
      }
    }
    const accuracy = (hits / LABELLED_TYPO_CASES.length) * 100;
    expect(accuracy).toBeGreaterThanOrEqual(90);
  });
});
