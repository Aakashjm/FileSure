import { SORT_OPTIONS, type SortOption, type UrlSearchState } from "@/types/searchUi";

const SORT_OPTION_SET = new Set<string>(SORT_OPTIONS);

export function isValidSortOption(value: string): value is SortOption {
  return SORT_OPTION_SET.has(value);
}

/**
 * Serializes search UI state into a clean query string, omitting empty and
 * default values so the URL stays readable and canonical.
 */
export function buildSearchQueryString(state: UrlSearchState): string {
  const params = new URLSearchParams();
  if (state.q.length > 0) {
    params.set("q", state.q);
  }
  if (state.state.length > 0) {
    params.set("state", state.state);
  }
  if (state.status.length > 0) {
    params.set("status", state.status);
  }
  if (state.sort !== "relevance") {
    params.set("sort", state.sort);
  }
  return params.toString();
}

export interface ParsedUrlState {
  state: UrlSearchState;
  rawSort: string;
  hasInvalidSort: boolean;
}

/**
 * Safely reads query parameters from URLSearchParams or Next.js searchParams
 * records without throwing on arrays or missing values.
 */
export function parseUrlSearchState(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): ParsedUrlState {
  const getSingle = (key: string): string => {
    if (input instanceof URLSearchParams) {
      return input.get(key) ?? "";
    }
    const raw = input[key];
    if (typeof raw === "string") return raw;
    if (Array.isArray(raw)) return raw[0] ?? "";
    return "";
  };

  const q = getSingle("q");
  const state = getSingle("state");
  const status = getSingle("status");
  const rawSort = getSingle("sort");

  const hasInvalidSort = rawSort.length > 0 && !isValidSortOption(rawSort);
  const sort: SortOption = isValidSortOption(rawSort) ? rawSort : "relevance";

  return {
    state: { q, state, status, sort },
    rawSort,
    hasInvalidSort,
  };
}
