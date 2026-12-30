import Fuse from "fuse.js";
import type { DidYouMeanSuggestion } from "@/lib/search/searchTypes";

/**
 * Maximum Fuse.js score allowed for a Did You Mean suggestion (lower = closer).
 * Slightly more permissive than POSSIBLE_FUZZY_MAX_SCORE (0.36) so near-misses
 * can be suggested on zero-result queries without suggesting unrelated noise.
 */
export const DID_YOU_MEAN_MAX_SCORE = 0.45;

export interface DidYouMeanEntry {
  original: string;
  normalized: string;
  core: string;
  source: "name" | "old_name";
}

export function createDidYouMeanIndex(
  entries: DidYouMeanEntry[],
): Fuse<DidYouMeanEntry> {
  return new Fuse(entries, {
    keys: ["core"],
    includeScore: true,
    ignoreLocation: true,
    minMatchCharLength: 3,
    threshold: DID_YOU_MEAN_MAX_SCORE,
    distance: 100,
    findAllMatches: false,
  });
}

/**
 * Suggests an alternative company name only when:
 * - No exact CIN, current-name, or former-name hit exists in the dataset
 * - A sufficiently close alternative exists (score <= DID_YOU_MEAN_MAX_SCORE)
 * - The normalized alternative differs from the normalized query
 */
export function getDidYouMeanSuggestion(params: {
  index: Fuse<DidYouMeanEntry>;
  normalizedQuery: string;
  coreQuery: string;
  hasExactMatch: boolean;
}): DidYouMeanSuggestion | null {
  const searchKey =
    params.coreQuery.length > 0 ? params.coreQuery : params.normalizedQuery;
  if (params.hasExactMatch || searchKey.length < 3) {
    return null;
  }

  const hits = params.index.search(searchKey, { limit: 10 });
  const candidates = hits
    .filter(
      (hit): hit is typeof hit & { score: number } =>
        typeof hit.score === "number" &&
        hit.score <= DID_YOU_MEAN_MAX_SCORE &&
        hit.item.normalized !== params.normalizedQuery,
    )
    .sort((a, b) => {
      if (a.score !== b.score) {
        return a.score - b.score;
      }
      if (a.item.source !== b.item.source) {
        return a.item.source === "name" ? -1 : 1;
      }
      return a.item.original.localeCompare(b.item.original);
    });

  const best = candidates[0];
  if (!best) {
    return null;
  }

  return {
    suggestion: best.item.original,
    source: best.item.source,
    fuseScore: best.score,
  };
}
