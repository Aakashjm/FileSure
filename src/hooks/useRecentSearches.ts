"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addRecentSearchEntry,
  clearRecentSearchesStorage,
  readRecentSearches,
  writeRecentSearches,
} from "@/lib/storage/localStore";

export interface RecentSearchesController {
  recentSearches: readonly string[];
  recordSearch: (rawQuery: string) => void;
  clearHistory: () => void;
}

/**
 * Browser-local recent search history (SSR-safe hydration).
 * Never transmits search history to any backend or external service.
 */
export function useRecentSearches(): RecentSearchesController {
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setRecentSearches(readRecentSearches());
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  const recordSearch = useCallback((rawQuery: string) => {
    setRecentSearches((prev) => {
      const next = addRecentSearchEntry(prev, rawQuery);
      if (next.length !== prev.length || next.some((v, i) => v !== prev[i])) {
        writeRecentSearches(next);
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setRecentSearches([]);
    clearRecentSearchesStorage();
  }, []);

  return {
    recentSearches,
    recordSearch,
    clearHistory,
  };
}
