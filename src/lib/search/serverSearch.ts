import "server-only";

import { loadCompanies } from "@/lib/data/loadCompanies";
import { matchesFilters, validateSearchFilters } from "@/lib/search/matchHelpers";
import {
  createCompanySearchIndex,
  searchCompaniesWithIndex,
  type CompanySearchIndex,
} from "@/lib/search/searchCompanies";
import { isValidSortOption } from "@/lib/ui/searchParams";
import type { CompanyRecord } from "@/types/company";
import type {
  DisplayCompanyResult,
  InvalidUrlParam,
  ServerQueryResponse,
  SortOption,
} from "@/types/searchUi";

let cachedCompanies: readonly CompanyRecord[] | null = null;
let cachedIndex: CompanySearchIndex | null = null;

function getSearchContext(): {
  companies: readonly CompanyRecord[];
  index: CompanySearchIndex;
} {
  const { companies } = loadCompanies();
  if (cachedCompanies !== companies || cachedIndex === null) {
    cachedCompanies = companies;
    cachedIndex = createCompanySearchIndex(companies);
  }
  return { companies, index: cachedIndex };
}

function sortDisplayResults(
  items: readonly DisplayCompanyResult[],
  sort: SortOption,
): DisplayCompanyResult[] {
  const copy = [...items];
  switch (sort) {
    case "relevance":
      return copy;
    case "name_asc":
      return copy.sort((a, b) => {
        const cmp = a.company.name.localeCompare(b.company.name);
        if (cmp !== 0) return cmp;
        return a.company.company_number.localeCompare(b.company.company_number);
      });
    case "name_desc":
      return copy.sort((a, b) => {
        const cmp = b.company.name.localeCompare(a.company.name);
        if (cmp !== 0) return cmp;
        return a.company.company_number.localeCompare(b.company.company_number);
      });
    case "incorporated_desc":
      return copy.sort((a, b) => {
        if (a.company.incorporated !== b.company.incorporated) {
          return b.company.incorporated.localeCompare(a.company.incorporated);
        }
        return a.company.company_number.localeCompare(b.company.company_number);
      });
    case "incorporated_asc":
      return copy.sort((a, b) => {
        if (a.company.incorporated !== b.company.incorporated) {
          return a.company.incorporated.localeCompare(b.company.incorporated);
        }
        return a.company.company_number.localeCompare(b.company.company_number);
      });
  }
}

function compareDefaultBrowse(a: CompanyRecord, b: CompanyRecord): number {
  const activeA = a.status === "Active" ? 0 : 1;
  const activeB = b.status === "Active" ? 0 : 1;
  if (activeA !== activeB) return activeA - activeB;
  if (a.incorporated !== b.incorporated) {
    return b.incorporated.localeCompare(a.incorporated);
  }
  return a.company_number.localeCompare(b.company_number);
}

export interface ServerQueryInput {
  q?: string | null;
  state?: string | null;
  status?: string | null;
  sort?: string | null;
}

/**
 * Single server-side entry point shared by SSR (page.tsx) and /api/companies.
 * Delegates search and filtering directly to accepted Phase 2 modules without
 * exposing data/companies.csv to the client.
 */
export function queryCompaniesOnServer(
  input: ServerQueryInput,
): ServerQueryResponse {
  const { companies, index } = getSearchContext();
  const totalDatasetCount = companies.length;

  const rawQuery = input.q ?? "";
  const rawState = input.state ?? "";
  const rawStatus = input.status ?? "";
  const rawSort = input.sort ?? "";

  const invalidUrlParams: InvalidUrlParam[] = [];
  let sort: SortOption = "relevance";
  if (rawSort.length > 0) {
    if (isValidSortOption(rawSort)) {
      sort = rawSort;
    } else {
      invalidUrlParams.push({
        param: "sort",
        value: rawSort,
        reason: `Unsupported sort option "${rawSort}". Using default relevance ordering.`,
      });
    }
  }

  // Validate filter inputs strictly via accepted Phase 2 validateSearchFilters()
  const rawFilterObj: Record<string, string> = {};
  if (rawState.length > 0) rawFilterObj.state = rawState;
  if (rawStatus.length > 0) rawFilterObj.status = rawStatus;

  const filterValidation = validateSearchFilters(
    Object.keys(rawFilterObj).length > 0 ? rawFilterObj : undefined,
  );

  if (!filterValidation.ok) {
    if (rawState.length > 0) {
      const stateCheck = validateSearchFilters({ state: rawState });
      if (!stateCheck.ok) {
        invalidUrlParams.push({
          param: "state",
          value: rawState,
          reason: stateCheck.message,
        });
      }
    }
    if (rawStatus.length > 0) {
      const statusCheck = validateSearchFilters({ status: rawStatus });
      if (!statusCheck.ok) {
        invalidUrlParams.push({
          param: "status",
          value: rawStatus,
          reason: statusCheck.message,
        });
      }
    }

    return {
      kind: "validation_error",
      originalQuery: rawQuery,
      normalizedQuery: "",
      code: "INVALID_FILTER",
      message: filterValidation.message,
      results: [],
      totalMatches: 0,
      didYouMean: null,
      meta: {
        totalDatasetCount,
        appliedFilters: {},
        sort,
        sortOverridesRelevance: false,
        isBrowseMode: rawQuery.length === 0,
        invalidUrlParams,
      },
    };
  }

  const appliedFilters = filterValidation.filters;

  // Empty query string -> browse mode (all 600 companies or filtered subset)
  if (rawQuery.length === 0) {
    const browsed = companies
      .filter((company) => matchesFilters(company, appliedFilters))
      .sort(compareDefaultBrowse);

    const displayItems: DisplayCompanyResult[] = browsed.map((company) => ({
      company,
      matchReason: null,
      confidence: null,
      fuseScore: null,
      matchedText: null,
      expandedQueryUsed: false,
    }));

    const sortedItems = sortDisplayResults(displayItems, sort);

    if (sortedItems.length === 0) {
      return {
        kind: "empty",
        originalQuery: "",
        normalizedQuery: "",
        results: [],
        totalMatches: 0,
        didYouMean: null,
        message: "No companies match the selected filters.",
        emptyReason: "filtered_browse_empty",
        meta: {
          totalDatasetCount,
          appliedFilters,
          sort,
          sortOverridesRelevance: false,
          isBrowseMode: true,
          invalidUrlParams,
        },
      };
    }

    return {
      kind: "success",
      originalQuery: "",
      normalizedQuery: "",
      results: sortedItems,
      totalMatches: sortedItems.length,
      didYouMean: null,
      meta: {
        totalDatasetCount,
        appliedFilters,
        sort,
        sortOverridesRelevance: false,
        isBrowseMode: true,
        invalidUrlParams,
      },
    };
  }

  // Non-empty query -> delegate straight to accepted Phase 2 search engine
  const outcome = searchCompaniesWithIndex(index, rawQuery, appliedFilters);

  if (outcome.kind === "validation_error") {
    invalidUrlParams.push({
      param: "q",
      value: rawQuery,
      reason: outcome.message,
    });

    return {
      kind: "validation_error",
      originalQuery: outcome.originalQuery,
      normalizedQuery: outcome.normalizedQuery,
      code: outcome.code,
      message: outcome.message,
      cinValidation: outcome.cinValidation,
      results: [],
      totalMatches: 0,
      didYouMean: null,
      meta: {
        totalDatasetCount,
        appliedFilters,
        sort,
        sortOverridesRelevance: false,
        isBrowseMode: false,
        invalidUrlParams,
      },
    };
  }

  if (outcome.kind === "empty") {
    const hasFilters =
      appliedFilters.state !== undefined || appliedFilters.status !== undefined;
    return {
      kind: "empty",
      originalQuery: outcome.originalQuery,
      normalizedQuery: outcome.normalizedQuery,
      results: [],
      totalMatches: 0,
      didYouMean: outcome.didYouMean,
      message: outcome.message,
      emptyReason: hasFilters ? "filtered_out" : "no_matches",
      meta: {
        totalDatasetCount,
        appliedFilters,
        sort,
        sortOverridesRelevance: false,
        isBrowseMode: false,
        invalidUrlParams,
      },
    };
  }

  const displayResults: DisplayCompanyResult[] = outcome.results.map((item) => ({
    company: item.company,
    matchReason: item.matchReason,
    confidence: item.confidence,
    fuseScore: item.fuseScore,
    matchedText: item.matchedText,
    expandedQueryUsed: item.expandedQueryUsed,
  }));

  const sortedResults = sortDisplayResults(displayResults, sort);

  return {
    kind: "success",
    originalQuery: outcome.originalQuery,
    normalizedQuery: outcome.normalizedQuery,
    results: sortedResults,
    totalMatches: sortedResults.length,
    didYouMean: null,
    meta: {
      totalDatasetCount,
      appliedFilters,
      sort,
      sortOverridesRelevance: sort !== "relevance",
      isBrowseMode: false,
      invalidUrlParams,
    },
  };
}
