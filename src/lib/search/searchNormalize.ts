import type { SearchValidationCode } from "@/lib/search/searchTypes";

export const MAX_QUERY_LENGTH = 100;

/**
 * Strict legal abbreviation canonicalization (bidirectional equivalence).
 * Both directions normalize to the canonical expanded form for matching.
 */
export const STRICT_LEGAL_EXPANSIONS: ReadonlyArray<
  readonly [abbreviation: string, expanded: string]
> = [
  ["pvt", "private"],
  ["ltd", "limited"],
  ["co", "company"],
  ["llp", "limited liability partnership"],
];

/**
 * Secondary soft expansions applied ONLY as fallback/secondary search queries.
 * Never used as global replacements on dataset records.
 */
export const SOFT_SECONDARY_EXPANSIONS: ReadonlyArray<
  readonly [abbreviation: string, expanded: string]
> = [
  ["tech", "technologies"],
  ["ind", "india"],
];

const PUNCTUATION_REGEX = /[().,&/:;'"!?[\]{}\-_+#@*\\|<>~`^=%$]+/g;
const MULTI_SPACE_REGEX = /\s+/g;

/**
 * Normalizes letter case, punctuation, and whitespace conservatively while
 * leaving the original source string untouched.
 */
export function normalizeBaseText(value: string): string {
  return value
    .toLowerCase()
    .replace(PUNCTUATION_REGEX, " ")
    .replace(MULTI_SPACE_REGEX, " ")
    .trim();
}

/**
 * Applies strict legal abbreviation normalization using word boundaries so
 * substrings inside words are never corrupted.
 */
export function normalizeLegalStrict(normalizedBase: string): string {
  let result = normalizedBase;
  for (const [abbrev, expanded] of STRICT_LEGAL_EXPANSIONS) {
    const pattern = new RegExp(`\\b${abbrev}\\b`, "g");
    result = result.replace(pattern, expanded);
  }
  return result.replace(MULTI_SPACE_REGEX, " ").trim();
}

/**
 * Contracts expanded legal forms back to abbreviations (supporting reverse
 * normalization diagnostics and tests).
 */
export function contractLegalStrict(normalizedText: string): string {
  let result = normalizedText;
  // Contract longest phrase ("limited liability partnership") before single words.
  result = result.replace(/\blimited liability partnership\b/g, "llp");
  result = result.replace(/\bprivate\b/g, "pvt");
  result = result.replace(/\blimited\b/g, "ltd");
  result = result.replace(/\bcompany\b/g, "co");
  return result.replace(MULTI_SPACE_REGEX, " ").trim();
}

/**
 * Applies conservative base + strict legal normalization for canonical matching.
 */
export function normalizeForMatching(value: string): string {
  return normalizeLegalStrict(normalizeBaseText(value));
}

/**
 * Removes standalone legal entity suffix words strictly for fuzzy brand-name
 * matching so shared "private limited" suffixes do not inflate similarity
 * between unrelated companies. Never used for exact matching or mutating records.
 */
export function stripLegalSuffixes(normalizedLegal: string): string {
  return normalizedLegal
    .replace(/\b(private|limited|liability|partnership|company)\b/g, " ")
    .replace(MULTI_SPACE_REGEX, " ")
    .trim();
}

/**
 * Produces a secondary soft-expanded query (Tech -> Technologies, Ind -> India).
 * Returns null if no token matched so callers skip redundant searches.
 */
export function applySoftSecondaryExpansions(
  normalizedLegal: string,
): string | null {
  let result = normalizedLegal;
  for (const [abbrev, expanded] of SOFT_SECONDARY_EXPANSIONS) {
    const pattern = new RegExp(`\\b${abbrev}\\b`, "g");
    result = result.replace(pattern, expanded);
  }
  const cleaned = result.replace(MULTI_SPACE_REGEX, " ").trim();
  return cleaned === normalizedLegal ? null : cleaned;
}

export type QueryValidationResult =
  | {
      ok: true;
      originalQuery: string;
      normalizedBase: string;
      normalizedLegal: string;
    }
  | {
      ok: false;
      originalQuery: string;
      normalizedQuery: string;
      code: SearchValidationCode;
      message: string;
    };

export function validateSearchQuery(rawQuery: unknown): QueryValidationResult {
  if (typeof rawQuery !== "string") {
    return {
      ok: false,
      originalQuery: "",
      normalizedQuery: "",
      code: "EMPTY_QUERY",
      message: "Query must be a non-empty string.",
    };
  }

  if (rawQuery.length === 0) {
    return {
      ok: false,
      originalQuery: rawQuery,
      normalizedQuery: "",
      code: "EMPTY_QUERY",
      message: "Please enter a company name, former name, or 21-character CIN.",
    };
  }

  if (rawQuery.trim().length === 0) {
    return {
      ok: false,
      originalQuery: rawQuery,
      normalizedQuery: "",
      code: "WHITESPACE_ONLY",
      message: "Query contains only whitespace. Please enter a search term.",
    };
  }

  if (rawQuery.length > MAX_QUERY_LENGTH) {
    return {
      ok: false,
      originalQuery: rawQuery,
      normalizedQuery: normalizeForMatching(rawQuery.slice(0, MAX_QUERY_LENGTH)),
      code: "QUERY_TOO_LONG",
      message: `Query exceeds maximum length of ${MAX_QUERY_LENGTH} characters.`,
    };
  }

  const normalizedBase = normalizeBaseText(rawQuery);
  if (normalizedBase.length === 0) {
    return {
      ok: false,
      originalQuery: rawQuery,
      normalizedQuery: "",
      code: "SYMBOL_ONLY",
      message: "Query contains only punctuation or symbols.",
    };
  }

  return {
    ok: true,
    originalQuery: rawQuery,
    normalizedBase,
    normalizedLegal: normalizeLegalStrict(normalizedBase),
  };
}
