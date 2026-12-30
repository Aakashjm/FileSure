import Fuse, { type Expression } from "fuse.js";
import type { CompanyRecord } from "@/types/company";
import { parseCinQuery } from "@/lib/cin/cinParser";
import {
  createDidYouMeanIndex,
  getDidYouMeanSuggestion,
  type DidYouMeanEntry,
} from "@/lib/search/didYouMean";
import {
  POSSIBLE_FUZZY_MAX_SCORE,
  SOFT_EXPANSION_RANK_SCORE,
  classifyFuzzyMatch,
  createSearchResultItem,
  matchesFilters,
  mergeCandidate,
  validateSearchFilters,
} from "@/lib/search/matchHelpers";
import { rankSearchResults } from "@/lib/search/rankResults";
import {
  applySoftSecondaryExpansions,
  normalizeForMatching,
  stripLegalSuffixes,
  validateSearchQuery,
} from "@/lib/search/searchNormalize";
import type {
  SearchOutcome,
  SearchResultItem,
} from "@/lib/search/searchTypes";

interface IndexedNameEntry {
  company: CompanyRecord;
  original: string;
  normalized: string;
  core: string;
}

export const FUSE_SEARCH_CONFIG = {
  includeScore: true,
  ignoreLocation: true,
  minMatchCharLength: 2,
  threshold: POSSIBLE_FUZZY_MAX_SCORE,
  findAllMatches: false,
} as const;

export const FUSE_WEIGHTED_KEYS = [
  { name: "core", weight: 0.85 },
  { name: "normalized", weight: 0.15 },
];

export interface CompanySearchIndex {
  readonly companies: readonly CompanyRecord[];
  readonly byCin: ReadonlyMap<string, CompanyRecord>;
  readonly byCurrentName: ReadonlyMap<string, readonly CompanyRecord[]>;
  readonly byFormerName: ReadonlyMap<string, readonly CompanyRecord[]>;
  readonly currentNameFuse: Fuse<IndexedNameEntry>;
  readonly formerNameFuse: Fuse<IndexedNameEntry>;
  readonly currentNameFullFuse: Fuse<IndexedNameEntry>;
  readonly formerNameFullFuse: Fuse<IndexedNameEntry>;
  readonly didYouMeanFuse: Fuse<DidYouMeanEntry>;
}

function appendToBucket(
  map: Map<string, CompanyRecord[]>,
  key: string,
  company: CompanyRecord,
): void {
  const existing = map.get(key);
  if (existing) {
    existing.push(company);
  } else {
    map.set(key, [company]);
  }
}

/**
 * Builds an in-memory search index from validated CompanyRecord items.
 * Never mutates or merges source records; identity is always company_number.
 */
export function createCompanySearchIndex(
  companies: readonly CompanyRecord[],
): CompanySearchIndex {
  const byCin = new Map<string, CompanyRecord>();
  const byCurrentName = new Map<string, CompanyRecord[]>();
  const byFormerName = new Map<string, CompanyRecord[]>();
  const currentEntries: IndexedNameEntry[] = [];
  const formerEntries: IndexedNameEntry[] = [];
  const didYouMeanSeen = new Set<string>();
  const didYouMeanEntries: DidYouMeanEntry[] = [];

  for (const company of companies) {
    byCin.set(company.company_number.toUpperCase(), company);

    const normalizedCurrent = normalizeForMatching(company.name);
    const coreCurrent = stripLegalSuffixes(normalizedCurrent) || normalizedCurrent;
    appendToBucket(byCurrentName, normalizedCurrent, company);
    currentEntries.push({
      company,
      original: company.name,
      normalized: normalizedCurrent,
      core: coreCurrent,
    });

    const dymCurrentKey = `name:${normalizedCurrent}`;
    if (!didYouMeanSeen.has(dymCurrentKey)) {
      didYouMeanSeen.add(dymCurrentKey);
      didYouMeanEntries.push({
        original: company.name,
        normalized: normalizedCurrent,
        core: coreCurrent,
        source: "name",
      });
    }

    if (company.old_name !== null) {
      const normalizedFormer = normalizeForMatching(company.old_name);
      const coreFormer = stripLegalSuffixes(normalizedFormer) || normalizedFormer;
      appendToBucket(byFormerName, normalizedFormer, company);
      formerEntries.push({
        company,
        original: company.old_name,
        normalized: normalizedFormer,
        core: coreFormer,
      });

      const dymFormerKey = `old_name:${normalizedFormer}`;
      if (!didYouMeanSeen.has(dymFormerKey)) {
        didYouMeanSeen.add(dymFormerKey);
        didYouMeanEntries.push({
          original: company.old_name,
          normalized: normalizedFormer,
          core: coreFormer,
          source: "old_name",
        });
      }
    }
  }

  const currentNameFuse = new Fuse(currentEntries, {
    ...FUSE_SEARCH_CONFIG,
    keys: FUSE_WEIGHTED_KEYS,
  });
  const formerNameFuse = new Fuse(formerEntries, {
    ...FUSE_SEARCH_CONFIG,
    keys: FUSE_WEIGHTED_KEYS,
  });
  const currentNameFullFuse = new Fuse(currentEntries, {
    ...FUSE_SEARCH_CONFIG,
    keys: ["normalized"],
  });
  const formerNameFullFuse = new Fuse(formerEntries, {
    ...FUSE_SEARCH_CONFIG,
    keys: ["normalized"],
  });
  const didYouMeanFuse = createDidYouMeanIndex(didYouMeanEntries);

  return {
    companies,
    byCin,
    byCurrentName,
    byFormerName,
    currentNameFuse,
    formerNameFuse,
    currentNameFullFuse,
    formerNameFullFuse,
    didYouMeanFuse,
  };
}

function collectFuseHits(params: {
  fuse: Fuse<IndexedNameEntry>;
  query: string | Expression;
  field: "name" | "old_name";
  expandedQueryUsed: boolean;
  candidates: Map<string, SearchResultItem>;
}): void {
  const hits = params.fuse.search(params.query);
  for (const hit of hits) {
    if (typeof hit.score !== "number") continue;
    const reason = classifyFuzzyMatch(hit.score, params.field);
    if (reason === null) continue;

    mergeCandidate(
      params.candidates,
      createSearchResultItem({
        company: hit.item.company,
        matchReason: reason,
        fuseScore: hit.score,
        matchedText: hit.item.original,
        expandedQueryUsed: params.expandedQueryUsed,
      }),
    );
  }
}

/**
 * Executes the ordered Phase 2 search pipeline against a prebuilt index:
 * 1. Validate query & filters
 * 2. Normalize case, punctuation, whitespace, and strict legal abbreviations
 * 3. Exact CIN lookup (with malformed CIN protection)
 * 4. Collect ALL exact current-name matches
 * 5. ALWAYS also collect ALL exact former-name matches
 * 6. Apply secondary soft expansions (Tech -> Technologies, Ind -> India)
 * 7. Execute Fuse.js fuzzy search on current & former names
 * 8. Classify match reason & confidence
 * 9. Apply optional validated filters
 * 10. Rank deterministically
 * 11. Evaluate Did You Mean when appropriate
 */
export function searchCompaniesWithIndex(
  index: CompanySearchIndex,
  rawQuery: unknown,
  rawFilters?: unknown,
): SearchOutcome {
  // 1. Validate query
  const queryValidation = validateSearchQuery(rawQuery);
  if (!queryValidation.ok) {
    return {
      kind: "validation_error",
      originalQuery: queryValidation.originalQuery,
      normalizedQuery: queryValidation.normalizedQuery,
      code: queryValidation.code,
      message: queryValidation.message,
      results: [],
      totalMatches: 0,
      didYouMean: null,
    };
  }

  // Validate optional filters
  const filterValidation = validateSearchFilters(rawFilters);
  if (!filterValidation.ok) {
    return {
      kind: "validation_error",
      originalQuery: queryValidation.originalQuery,
      normalizedQuery: queryValidation.normalizedLegal,
      code: "INVALID_FILTER",
      message: filterValidation.message,
      results: [],
      totalMatches: 0,
      didYouMean: null,
    };
  }

  const { originalQuery, normalizedLegal } = queryValidation;
  const appliedFilters = filterValidation.filters;

  // 2 & 3. Check CIN-like query and attempt exact CIN lookup
  const cinParse = parseCinQuery(originalQuery);
  if (cinParse.classification === "malformed_cin") {
    return {
      kind: "validation_error",
      originalQuery,
      normalizedQuery: cinParse.normalizedCandidate,
      code: "MALFORMED_CIN",
      message: cinParse.errors.join(" "),
      cinValidation: cinParse,
      results: [],
      totalMatches: 0,
      didYouMean: null,
    };
  }

  if (cinParse.classification === "valid_cin") {
    const exactCompany = index.byCin.get(cinParse.normalizedCandidate);
    if (!exactCompany) {
      return {
        kind: "empty",
        originalQuery,
        normalizedQuery: cinParse.normalizedCandidate,
        appliedFilters,
        results: [],
        totalMatches: 0,
        didYouMean: null,
        message: `No company found with CIN "${cinParse.normalizedCandidate}".`,
      };
    }

    if (!matchesFilters(exactCompany, appliedFilters)) {
      return {
        kind: "empty",
        originalQuery,
        normalizedQuery: cinParse.normalizedCandidate,
        appliedFilters,
        results: [],
        totalMatches: 0,
        didYouMean: null,
        message: `A company matched CIN "${cinParse.normalizedCandidate}", but it did not match the applied filters.`,
      };
    }

    const resultItem = createSearchResultItem({
      company: exactCompany,
      matchReason: "exact_cin",
      fuseScore: null,
      matchedText: exactCompany.company_number,
    });

    return {
      kind: "success",
      originalQuery,
      normalizedQuery: cinParse.normalizedCandidate,
      appliedFilters,
      results: [resultItem],
      totalMatches: 1,
      didYouMean: null,
    };
  }

  // 4 & 5. Collect exact normalized current-name AND exact normalized former-name matches
  const candidates = new Map<string, SearchResultItem>();
  let hasExactMatch = false;

  const exactCurrentMatches = index.byCurrentName.get(normalizedLegal);
  if (exactCurrentMatches && exactCurrentMatches.length > 0) {
    hasExactMatch = true;
    for (const company of exactCurrentMatches) {
      mergeCandidate(
        candidates,
        createSearchResultItem({
          company,
          matchReason: "exact_current_name",
          fuseScore: null,
          matchedText: company.name,
        }),
      );
    }
  }

  // CRITICAL: Never stop after current-name matches; always collect former-name matches too.
  const exactFormerMatches = index.byFormerName.get(normalizedLegal);
  if (exactFormerMatches && exactFormerMatches.length > 0) {
    hasExactMatch = true;
    for (const company of exactFormerMatches) {
      mergeCandidate(
        candidates,
        createSearchResultItem({
          company,
          matchReason: "exact_former_name",
          fuseScore: null,
          matchedText: company.old_name ?? company.name,
        }),
      );
    }
  }

  // 6. Apply secondary soft expansions (Tech -> Technologies, Ind -> India)
  const softExpandedQuery = applySoftSecondaryExpansions(normalizedLegal);
  if (softExpandedQuery !== null) {
    const expandedCurrentMatches = index.byCurrentName.get(softExpandedQuery);
    if (expandedCurrentMatches) {
      for (const company of expandedCurrentMatches) {
        mergeCandidate(
          candidates,
          createSearchResultItem({
            company,
            matchReason: "strong_current_name_fuzzy",
            fuseScore: SOFT_EXPANSION_RANK_SCORE,
            matchedText: company.name,
            expandedQueryUsed: true,
          }),
        );
      }
    }

    const expandedFormerMatches = index.byFormerName.get(softExpandedQuery);
    if (expandedFormerMatches) {
      for (const company of expandedFormerMatches) {
        mergeCandidate(
          candidates,
          createSearchResultItem({
            company,
            matchReason: "strong_former_name_fuzzy",
            fuseScore: SOFT_EXPANSION_RANK_SCORE,
            matchedText: company.old_name ?? company.name,
            expandedQueryUsed: true,
          }),
        );
      }
    }
  }

  // 7 & 8. Execute Fuse.js fuzzy search across current and former names.
  // Use weighted core (0.85) + full normalized (0.15) keys so shared legal
  // suffixes do not create false positives while legal-form agreement still
  // breaks ties naturally inside Fuse.js's own score.
  const coreQuery = stripLegalSuffixes(normalizedLegal);
  const useCore = coreQuery.length > 0;
  const primaryQuery: string | { $or: Array<{ core?: string; normalized?: string }> } = useCore
    ? { $or: [{ core: coreQuery }, { normalized: normalizedLegal }] }
    : normalizedLegal;
  const currentFuse = useCore ? index.currentNameFuse : index.currentNameFullFuse;
  const formerFuse = useCore ? index.formerNameFuse : index.formerNameFullFuse;

  collectFuseHits({
    fuse: currentFuse,
    query: primaryQuery,
    field: "name",
    expandedQueryUsed: false,
    candidates,
  });
  collectFuseHits({
    fuse: formerFuse,
    query: primaryQuery,
    field: "old_name",
    expandedQueryUsed: false,
    candidates,
  });

  if (softExpandedQuery !== null) {
    const expandedCore = stripLegalSuffixes(softExpandedQuery);
    const expandedUseCore = expandedCore.length > 0;
    const expandedPrimary: string | { $or: Array<{ core?: string; normalized?: string }> } =
      expandedUseCore
        ? { $or: [{ core: expandedCore }, { normalized: softExpandedQuery }] }
        : softExpandedQuery;
    collectFuseHits({
      fuse: expandedUseCore ? index.currentNameFuse : index.currentNameFullFuse,
      query: expandedPrimary,
      field: "name",
      expandedQueryUsed: true,
      candidates,
    });
    collectFuseHits({
      fuse: expandedUseCore ? index.formerNameFuse : index.formerNameFullFuse,
      query: expandedPrimary,
      field: "old_name",
      expandedQueryUsed: true,
      candidates,
    });
  }

  // 9. Apply optional validated filters
  const filtered: SearchResultItem[] = [];
  for (const item of candidates.values()) {
    if (matchesFilters(item.company, appliedFilters)) {
      filtered.push(item);
    }
  }

  // 10. Apply deterministic ranking
  const ranked = rankSearchResults(filtered);

  if (ranked.length > 0) {
    return {
      kind: "success",
      originalQuery,
      normalizedQuery: normalizedLegal,
      appliedFilters,
      results: ranked,
      totalMatches: ranked.length,
      didYouMean: null,
    };
  }

  // 11. Evaluate Did You Mean suggestion (only when no exact match exists in dataset)
  const suggestion = getDidYouMeanSuggestion({
    index: index.didYouMeanFuse,
    normalizedQuery: normalizedLegal,
    coreQuery,
    hasExactMatch,
  });

  const filterApplied =
    appliedFilters.state !== undefined || appliedFilters.status !== undefined;
  const message =
    hasExactMatch && filterApplied
      ? `Matches exist for "${originalQuery}", but none match the applied filters.`
      : `No companies matched "${originalQuery}".`;

  return {
    kind: "empty",
    originalQuery,
    normalizedQuery: normalizedLegal,
    appliedFilters,
    results: [],
    totalMatches: 0,
    didYouMean: suggestion,
    message,
  };
}

/**
 * Convenience function that indexes and searches in one call.
 * For repeated queries, reuse createCompanySearchIndex().
 */
export function searchCompanies(
  rawQuery: unknown,
  companies: readonly CompanyRecord[],
  rawFilters?: unknown,
): SearchOutcome {
  const index = createCompanySearchIndex(companies);
  return searchCompaniesWithIndex(index, rawQuery, rawFilters);
}
