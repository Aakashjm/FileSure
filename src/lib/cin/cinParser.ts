import { validateCinStructure } from "@/lib/data/validateCompanies";
import { STATE_TO_CIN_CODE } from "@/types/company";
import type { CinQueryParseResult } from "@/lib/search/searchTypes";

const CIN_LENGTH = 21;
const COMPACT_ALPHANUM_REGEX = /^[A-Z0-9]+$/;
const CIN_PREFIX_LIKE_REGEX = /^[A-Z]\d{4,6}[A-Z]{1,3}\d{2,5}/;
const CIN_YEAR_TYPE_LIKE_REGEX = /^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}/;
const CIN_DIGIT_HEAVY_REGEX = /^[A-Z]\d/;
const KNOWN_CIN_STATE_CODES = new Set<string>(Object.values(STATE_TO_CIN_CODE));

/**
 * Determines whether a single-token query looks like a CIN, is structurally
 * valid, or is malformed. Never invents anatomy for malformed inputs and never
 * claims official MCA verification.
 */
export function parseCinQuery(rawQuery: string): CinQueryParseResult {
  const trimmed = rawQuery.trim();
  const compact = trimmed.toUpperCase();

  // Multi-word queries are treated as company name queries, not CINs.
  if (compact.length === 0 || /\s/.test(compact)) {
    return {
      classification: "not_cin",
      normalizedCandidate: compact,
      components: null,
      errors: [],
    };
  }

  // Exact structural validation via Phase 1 validator.
  if (compact.length === CIN_LENGTH) {
    const structure = validateCinStructure(compact);
    if (structure.valid && structure.components) {
      if (structure.components.state_code === "TS") {
        return {
          classification: "malformed_cin",
          normalizedCandidate: compact,
          components: null,
          errors: [
            'Telangana CINs in this dataset use state code "TG", not "TS".',
          ],
        };
      }

      return {
        classification: "valid_cin",
        normalizedCandidate: compact,
        components: structure.components,
        errors: [],
      };
    }

    if (
      CIN_YEAR_TYPE_LIKE_REGEX.test(compact) ||
      CIN_PREFIX_LIKE_REGEX.test(compact)
    ) {
      return {
        classification: "malformed_cin",
        normalizedCandidate: compact,
        components: null,
        errors:
          structure.errors.length > 0
            ? structure.errors
            : ["CIN structure is invalid."],
      };
    }
  }

  // Catch truncated, overlong, or corrupted single-token CIN attempts safely.
  const digitCount = (compact.match(/\d/g) ?? []).length;
  const looksCinLike =
    COMPACT_ALPHANUM_REGEX.test(compact) &&
    (CIN_PREFIX_LIKE_REGEX.test(compact) ||
      (compact.length >= 16 &&
        compact.length <= 24 &&
        digitCount >= 8 &&
        CIN_DIGIT_HEAVY_REGEX.test(compact)));

  if (!looksCinLike) {
    // Also catch CIN-like tokens containing stray punctuation (e.g. "U63241-UP-2023-PTC-100000").
    const stripped = compact.replace(/[-_\s/]+/g, "");
    if (
      compact !== stripped &&
      stripped.length >= 16 &&
      stripped.length <= 24 &&
      CIN_PREFIX_LIKE_REGEX.test(stripped)
    ) {
      return {
        classification: "malformed_cin",
        normalizedCandidate: compact,
        components: null,
        errors: [
          `CIN must be exactly ${CIN_LENGTH} alphanumeric characters without separators.`,
        ],
      };
    }

    return {
      classification: "not_cin",
      normalizedCandidate: compact,
      components: null,
      errors: [],
    };
  }

  const errors: string[] = [];
  if (compact.length !== CIN_LENGTH) {
    errors.push(
      `CIN must be exactly ${CIN_LENGTH} characters long (received ${compact.length}).`,
    );
  }
  const structure = validateCinStructure(compact);
  for (const err of structure.errors) {
    if (!errors.includes(err)) {
      errors.push(err);
    }
  }
  if (
    compact.length === CIN_LENGTH &&
    structure.components &&
    !KNOWN_CIN_STATE_CODES.has(structure.components.state_code) &&
    structure.components.state_code === "TS"
  ) {
    errors.push('Telangana CINs in this dataset use state code "TG", not "TS".');
  }

  return {
    classification: "malformed_cin",
    normalizedCandidate: compact,
    components: null,
    errors:
      errors.length > 0 ? errors : ["CIN format is invalid."],
  };
}
