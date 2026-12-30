import type { CompanyRecord } from "@/types/company";
import type {
  CinQueryParseResult,
  ConfidenceLabel,
  DidYouMeanSuggestion,
  MatchReason,
  SearchFilters,
  SearchValidationCode,
} from "@/lib/search/searchTypes";

export const SORT_OPTIONS = [
  "relevance",
  "name_asc",
  "name_desc",
  "incorporated_desc",
  "incorporated_asc",
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];

export interface UrlSearchState {
  q: string;
  state: string;
  status: string;
  sort: SortOption;
}

export interface InvalidUrlParam {
  param: "q" | "state" | "status" | "sort";
  value: string;
  reason: string;
}

export interface DisplayCompanyResult {
  company: CompanyRecord;
  matchReason: MatchReason | null;
  confidence: ConfidenceLabel | null;
  /** Raw Fuse.js ranking score (lower is closer). Null for exact matches and browse mode. Never a percentage. */
  fuseScore: number | null;
  matchedText: string | null;
  expandedQueryUsed: boolean;
}

export interface ServerQueryMeta {
  totalDatasetCount: number;
  appliedFilters: SearchFilters;
  sort: SortOption;
  sortOverridesRelevance: boolean;
  isBrowseMode: boolean;
  invalidUrlParams: InvalidUrlParam[];
}

export interface ServerSuccessResponse {
  kind: "success";
  originalQuery: string;
  normalizedQuery: string;
  results: DisplayCompanyResult[];
  totalMatches: number;
  didYouMean: null;
  meta: ServerQueryMeta;
}

export interface ServerEmptyResponse {
  kind: "empty";
  originalQuery: string;
  normalizedQuery: string;
  results: [];
  totalMatches: 0;
  didYouMean: DidYouMeanSuggestion | null;
  message: string;
  emptyReason: "no_matches" | "filtered_out" | "filtered_browse_empty";
  meta: ServerQueryMeta;
}

export interface ServerValidationErrorResponse {
  kind: "validation_error";
  originalQuery: string;
  normalizedQuery: string;
  code: SearchValidationCode | "INVALID_SORT";
  message: string;
  cinValidation?: CinQueryParseResult;
  results: [];
  totalMatches: 0;
  didYouMean: null;
  meta: ServerQueryMeta;
}

export type ServerQueryResponse =
  | ServerSuccessResponse
  | ServerEmptyResponse
  | ServerValidationErrorResponse;
