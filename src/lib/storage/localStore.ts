import { MAX_QUERY_LENGTH } from "@/lib/search/searchNormalize";

export const RECENT_SEARCHES_STORAGE_KEY = "filesure_recent_searches_v1";
export const PINNED_COMPANIES_STORAGE_KEY = "filesure_pinned_companies_v1";
export const MAX_RECENT_SEARCHES = 8;
export const MAX_PINNED_COMPANIES = 50;

export interface StoredPinnedCompany {
  company_number: string;
  pinnedAt: string;
}

function getSafeLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readRecentSearches(storage?: Storage | null): string[] {
  const target = storage === undefined ? getSafeLocalStorage() : storage;
  if (!target) return [];

  try {
    const raw = target.getItem(RECENT_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seen = new Set<string>();
    const result: string[] = [];
    for (const entry of parsed) {
      if (typeof entry !== "string") continue;
      const trimmed = entry.trim();
      if (trimmed.length === 0 || trimmed.length > MAX_QUERY_LENGTH) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(trimmed);
      if (result.length >= MAX_RECENT_SEARCHES) break;
    }
    return result;
  } catch {
    return [];
  }
}

export function addRecentSearchEntry(
  current: readonly string[],
  rawQuery: string,
): string[] {
  const trimmed = rawQuery.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_QUERY_LENGTH) {
    return [...current];
  }
  const normalizedKey = trimmed.toLowerCase();
  const deduped = current.filter((item) => item.toLowerCase() !== normalizedKey);
  return [trimmed, ...deduped].slice(0, MAX_RECENT_SEARCHES);
}

export function writeRecentSearches(
  entries: readonly string[],
  storage?: Storage | null,
): boolean {
  const target = storage === undefined ? getSafeLocalStorage() : storage;
  if (!target) return false;
  try {
    target.setItem(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_RECENT_SEARCHES)),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearRecentSearchesStorage(storage?: Storage | null): boolean {
  const target = storage === undefined ? getSafeLocalStorage() : storage;
  if (!target) return false;
  try {
    target.removeItem(RECENT_SEARCHES_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function readPinnedCompanies(
  storage?: Storage | null,
): StoredPinnedCompany[] {
  const target = storage === undefined ? getSafeLocalStorage() : storage;
  if (!target) return [];

  try {
    const raw = target.getItem(PINNED_COMPANIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seen = new Set<string>();
    const result: StoredPinnedCompany[] = [];
    for (const item of parsed) {
      if (typeof item !== "object" || item === null) continue;
      const candidate = item as Record<string, unknown>;
      const cin = candidate.company_number;
      const pinnedAt = candidate.pinnedAt;
      if (typeof cin !== "string" || cin.trim().length === 0) continue;
      const cleanCin = cin.trim().toUpperCase();
      if (seen.has(cleanCin)) continue;
      seen.add(cleanCin);
      result.push({
        company_number: cleanCin,
        pinnedAt: typeof pinnedAt === "string" ? pinnedAt : "",
      });
      if (result.length >= MAX_PINNED_COMPANIES) break;
    }
    return result;
  } catch {
    return [];
  }
}

export function writePinnedCompanies(
  entries: readonly StoredPinnedCompany[],
  storage?: Storage | null,
): boolean {
  const target = storage === undefined ? getSafeLocalStorage() : storage;
  if (!target) return false;
  try {
    target.setItem(
      PINNED_COMPANIES_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_PINNED_COMPANIES)),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearPinnedCompaniesStorage(storage?: Storage | null): boolean {
  const target = storage === undefined ? getSafeLocalStorage() : storage;
  if (!target) return false;
  try {
    target.removeItem(PINNED_COMPANIES_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
