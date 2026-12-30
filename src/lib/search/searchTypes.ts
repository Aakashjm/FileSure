import type { CinComponents, CompanyRecord, CompanyStatus } from "@/types/company";

export const MATCH_REASONS = [
  "exact_cin",
  "exact_current_name",
  "exact_former_name",
  "strong_current_name_fuzzy",
  "strong_former_name_fuzzy",
  "possible_current_name",
  "possible_former_name",
] as const;

export type MatchReason = (typeof MATCH_REASONS)[number];

export const MATCH_PRIORITY: Record<MatchReason, number> = {
  exact_cin: 1,
  exact_current_name: 2,
  exact_former_name: 3,
  strong_current_name_fuzzy: 4,
  strong_former_name_fuzzy: 5,
  possible_current_name: 6,
  possible_former_name: 7,
};

export type ConfidenceLabel = "Exact" | "Strong" | "Possible";

export const MATCH_CONFIDENCE: Record<MatchReason, ConfidenceLabel> = {
  exact_cin: "Exact",
  exact_current_name: "Exact",
  exact_former_name: "Exact",
  strong_current_name_fuzzy: "Strong",
  strong_former_name_fuzzy: "Strong",
  possible_current_name: "Possible",
  possible_former_name: "Possible",
};

export interface SearchFilters {
  state?: string;
  status?: CompanyStatus;
}

export interface SearchResultItem {
  company: CompanyRecord;
  matchReason: MatchReason;
  confidence: ConfidenceLabel;
  priority: number;
  /** Raw Fuse.js ranking score (lower is closer). Null for exact matches. Not a percentage. */
  fuseScore: number | null;
  /** Original source text from the matched field (company_number, name, or old_name). */
  matchedText: string;
  /** True when a secondary soft expansion (Tech -> Technologies, Ind -> India) produced this hit. */
  expandedQueryUsed: boolean;
}

export interface DidYouMeanSuggestion {
  suggestion: string;
  source: "name" | "old_name";
  /** Raw Fuse.js ranking score (lower is closer). Not a percentage. */
  fuseScore: number;
}

export type CinQueryClassification = "not_cin" | "valid_cin" | "malformed_cin";

export interface CinQueryParseResult {
  classification: CinQueryClassification;
  normalizedCandidate: string;
  components: CinComponents | null;
  errors: string[];
}

export type SearchValidationCode =
  | "EMPTY_QUERY"
  | "WHITESPACE_ONLY"
  | "SYMBOL_ONLY"
  | "QUERY_TOO_LONG"
  | "MALFORMED_CIN"
  | "INVALID_FILTER";

export interface SearchSuccessOutcome {
  kind: "success";
  originalQuery: string;
  normalizedQuery: string;
  appliedFilters: SearchFilters;
  results: SearchResultItem[];
  totalMatches: number;
  didYouMean: null;
}

export interface SearchEmptyOutcome {
  kind: "empty";
  originalQuery: string;
  normalizedQuery: string;
  appliedFilters: SearchFilters;
  results: [];
  totalMatches: 0;
  didYouMean: DidYouMeanSuggestion | null;
  message: string;
}

export interface SearchValidationErrorOutcome {
  kind: "validation_error";
  originalQuery: string;
  normalizedQuery: string;
  code: SearchValidationCode;
  message: string;
  cinValidation?: CinQueryParseResult;
  results: [];
  totalMatches: 0;
  didYouMean: null;
}

export type SearchOutcome =
  | SearchSuccessOutcome
  | SearchEmptyOutcome
  | SearchValidationErrorOutcome;
