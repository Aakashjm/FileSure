import { z } from "zod";
import {
  COMPANY_STATUSES,
  STATE_TO_CIN_CODE,
  type CompanyRecord,
  type KnownCompanyState,
} from "@/types/company";
import {
  MATCH_CONFIDENCE,
  MATCH_PRIORITY,
  type ConfidenceLabel,
  type MatchReason,
  type SearchFilters,
  type SearchResultItem,
} from "@/lib/search/searchTypes";

/**
 * Calibrated Fuse.js ranking score thresholds (lower score = closer match).
 * Evaluated empirically against legal-suffix-stripped core keys so unrelated
 * companies sharing "Private Limited" do not produce false positives.
 * Fuse scores are NOT percentages.
 */
export const STRONG_FUZZY_MAX_SCORE = 0.25;
export const POSSIBLE_FUZZY_MAX_SCORE = 0.36;

/**
 * Neutral Fuse ranking score assigned to secondary soft-expansion exact matches
 * so they rank cleanly inside strong fuzzy priority (below true exact hits).
 */
export const SOFT_EXPANSION_RANK_SCORE = 0.05;

const KNOWN_STATES = Object.keys(STATE_TO_CIN_CODE) as KnownCompanyState[];
const CANONICAL_STATE_BY_LOWER = new Map<string, KnownCompanyState>(
  KNOWN_STATES.map((state) => [state.toLowerCase(), state]),
);

const searchFiltersSchema = z
  .object({
    state: z
      .string()
      .min(1, "State filter cannot be empty.")
      .refine((v) => v.trim().length > 0, "State filter cannot be whitespace only.")
      .refine(
        (v) => CANONICAL_STATE_BY_LOWER.has(v.trim().toLowerCase()),
        `State filter must be one of: ${KNOWN_STATES.join(", ")}.`,
      )
      .optional(),
    status: z
      .enum(COMPANY_STATUSES, {
        error: `Status filter must be one of: ${COMPANY_STATUSES.join(", ")}.`,
      })
      .optional(),
  })
  .strict();

export type FilterValidationResult =
  | { ok: true; filters: SearchFilters }
  | { ok: false; message: string };

export function validateSearchFilters(rawFilters: unknown): FilterValidationResult {
  if (rawFilters === undefined || rawFilters === null) {
    return { ok: true, filters: {} };
  }

  const parsed = searchFiltersSchema.safeParse(rawFilters);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => i.message).join(" ");
    return {
      ok: false,
      message: `Invalid filter input: ${details}`,
    };
  }

  const normalized: SearchFilters = {};
  if (parsed.data.state !== undefined) {
    normalized.state = CANONICAL_STATE_BY_LOWER.get(
      parsed.data.state.trim().toLowerCase(),
    )!;
  }
  if (parsed.data.status !== undefined) {
    normalized.status = parsed.data.status;
  }

  return { ok: true, filters: normalized };
}

export function matchesFilters(
  company: CompanyRecord,
  filters: SearchFilters,
): boolean {
  if (
    filters.state !== undefined &&
    company.state.toLowerCase() !== filters.state.toLowerCase()
  ) {
    return false;
  }
  if (filters.status !== undefined && company.status !== filters.status) {
    return false;
  }
  return true;
}

export function getMatchPriority(reason: MatchReason): number {
  return MATCH_PRIORITY[reason];
}

export function getMatchConfidence(reason: MatchReason): ConfidenceLabel {
  return MATCH_CONFIDENCE[reason];
}

export function classifyFuzzyMatch(
  fuseScore: number,
  field: "name" | "old_name",
): MatchReason | null {
  if (!Number.isFinite(fuseScore) || fuseScore > POSSIBLE_FUZZY_MAX_SCORE) {
    return null;
  }
  if (fuseScore <= STRONG_FUZZY_MAX_SCORE) {
    return field === "name"
      ? "strong_current_name_fuzzy"
      : "strong_former_name_fuzzy";
  }
  return field === "name" ? "possible_current_name" : "possible_former_name";
}

export function createSearchResultItem(params: {
  company: CompanyRecord;
  matchReason: MatchReason;
  fuseScore: number | null;
  matchedText: string;
  expandedQueryUsed?: boolean;
}): SearchResultItem {
  return {
    company: params.company,
    matchReason: params.matchReason,
    confidence: getMatchConfidence(params.matchReason),
    priority: getMatchPriority(params.matchReason),
    fuseScore: params.fuseScore,
    matchedText: params.matchedText,
    expandedQueryUsed: params.expandedQueryUsed ?? false,
  };
}

/**
 * Merges candidate matches keyed strictly by unique company_number, retaining
 * only the highest-priority (and lowest Fuse score on tie) match per entity.
 * Never merges two distinct company_number records.
 */
export function mergeCandidate(
  map: Map<string, SearchResultItem>,
  candidate: SearchResultItem,
): void {
  const key = candidate.company.company_number;
  const existing = map.get(key);
  if (!existing) {
    map.set(key, candidate);
    return;
  }

  if (candidate.priority < existing.priority) {
    map.set(key, candidate);
    return;
  }

  if (candidate.priority === existing.priority) {
    const candidateScore = candidate.fuseScore ?? 0;
    const existingScore = existing.fuseScore ?? 0;
    if (candidateScore < existingScore) {
      map.set(key, candidate);
    }
  }
}
