import type { SearchResultItem } from "@/lib/search/searchTypes";

/**
 * Deterministic comparator for search results:
 * 1. Match priority ascending (Exact CIN -> Possible former name)
 * 2. Fuse ranking score ascending (exact matches use neutral value 0)
 * 3. Active status first
 * 4. Newest incorporation date first (ISO YYYY-MM-DD descending)
 * 5. company_number ascending
 */
export function compareSearchResults(
  a: SearchResultItem,
  b: SearchResultItem,
): number {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }

  const scoreA = a.fuseScore ?? 0;
  const scoreB = b.fuseScore ?? 0;
  if (scoreA !== scoreB) {
    return scoreA - scoreB;
  }

  const activeA = a.company.status === "Active" ? 0 : 1;
  const activeB = b.company.status === "Active" ? 0 : 1;
  if (activeA !== activeB) {
    return activeA - activeB;
  }

  if (a.company.incorporated !== b.company.incorporated) {
    return b.company.incorporated.localeCompare(a.company.incorporated);
  }

  return a.company.company_number.localeCompare(b.company.company_number);
}

export function rankSearchResults(
  items: readonly SearchResultItem[],
): SearchResultItem[] {
  return [...items].sort(compareSearchResults);
}
