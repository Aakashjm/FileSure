import { describe, expect, it } from "vitest";
import {
  MAX_RECENT_SEARCHES,
  PINNED_COMPANIES_STORAGE_KEY,
  RECENT_SEARCHES_STORAGE_KEY,
  addRecentSearchEntry,
  clearPinnedCompaniesStorage,
  clearRecentSearchesStorage,
  readPinnedCompanies,
  readRecentSearches,
  writePinnedCompanies,
  writeRecentSearches,
} from "@/lib/storage/localStore";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("localStore (recent searches & pinned companies)", () => {
  it("ignores empty/whitespace queries, deduplicates case-insensitively, and enforces max history length", () => {
    let entries: string[] = [];
    entries = addRecentSearchEntry(entries, "");
    entries = addRecentSearchEntry(entries, "   ");
    expect(entries).toEqual([]);

    entries = addRecentSearchEntry(entries, "Manthan Logistics");
    entries = addRecentSearchEntry(entries, "Everline Foods");
    entries = addRecentSearchEntry(entries, "  manthan logistics ");
    expect(entries).toEqual(["manthan logistics", "Everline Foods"]);

    for (let i = 1; i <= 12; i += 1) {
      entries = addRecentSearchEntry(entries, `Query ${i}`);
    }
    expect(entries).toHaveLength(MAX_RECENT_SEARCHES);
    expect(entries[0]).toBe("Query 12");
  });

  it("persists and clears recent searches safely and handles corrupted JSON", () => {
    const storage = createMemoryStorage();
    expect(writeRecentSearches(["Alpha", "Beta"], storage)).toBe(true);
    expect(readRecentSearches(storage)).toEqual(["Alpha", "Beta"]);

    storage.setItem(RECENT_SEARCHES_STORAGE_KEY, "{not valid json");
    expect(readRecentSearches(storage)).toEqual([]);

    storage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify([42, null, "  Valid  ", "valid"]));
    expect(readRecentSearches(storage)).toEqual(["Valid"]);

    expect(clearRecentSearchesStorage(storage)).toBe(true);
    expect(readRecentSearches(storage)).toEqual([]);
  });

  it("persists pinned company_number IDs uniquely, handles corrupted storage, and clears cleanly", () => {
    const storage = createMemoryStorage();
    writePinnedCompanies(
      [
        { company_number: "u16488tg1997ptc100685", pinnedAt: "2026-12-30T00:00:00Z" },
        { company_number: "U16488TG1997PTC100685", pinnedAt: "2026-12-30T00:01:00Z" },
        { company_number: "U98736TG2000PTC157129", pinnedAt: "2026-12-30T00:02:00Z" },
      ],
      storage,
    );
    expect(readPinnedCompanies(storage)).toEqual([
      { company_number: "U16488TG1997PTC100685", pinnedAt: "2026-12-30T00:00:00Z" },
      { company_number: "U98736TG2000PTC157129", pinnedAt: "2026-12-30T00:02:00Z" },
    ]);

    storage.setItem(PINNED_COMPANIES_STORAGE_KEY, "corrupted!");
    expect(readPinnedCompanies(storage)).toEqual([]);

    expect(clearPinnedCompaniesStorage(storage)).toBe(true);
    expect(readPinnedCompanies(storage)).toEqual([]);
  });

  it("handles unavailable storage gracefully without throwing", () => {
    expect(readRecentSearches(null)).toEqual([]);
    expect(writeRecentSearches(["Alpha"], null)).toBe(false);
    expect(readPinnedCompanies(null)).toEqual([]);
    expect(writePinnedCompanies([], null)).toBe(false);
  });
});
