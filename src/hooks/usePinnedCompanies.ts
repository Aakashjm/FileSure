"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearPinnedCompaniesStorage,
  MAX_PINNED_COMPANIES,
  readPinnedCompanies,
  writePinnedCompanies,
  type StoredPinnedCompany,
} from "@/lib/storage/localStore";
import type { LookupCompaniesResponse } from "@/app/api/companies/lookup/route";
import type { CompanyRecord } from "@/types/company";

export interface ResolvedPinnedItem {
  company_number: string;
  pinnedAt: string;
  company: CompanyRecord | null;
  status: "loading" | "resolved" | "missing";
}

export interface PinnedCompaniesController {
  pinnedEntries: readonly StoredPinnedCompany[];
  resolvedItems: readonly ResolvedPinnedItem[];
  isLoading: boolean;
  error: string | null;
  isPinned: (companyNumber: string) => boolean;
  togglePin: (company: CompanyRecord) => void;
  unpin: (companyNumber: string) => void;
  clearAll: () => void;
}

/**
 * Persists only pinned company_number IDs in localStorage and always resolves
 * authoritative CompanyRecord details from the server dataset via
 * GET /api/companies/lookup. Never trusts or caches client-supplied company
 * objects. Guards against stale asynchronous lookup responses during rapid
 * pin/unpin/clear-all interactions.
 */
export function usePinnedCompanies(): PinnedCompaniesController {
  const [pinnedEntries, setPinnedEntries] = useState<StoredPinnedCompany[]>([]);
  const [recordMap, setRecordMap] = useState<Record<string, CompanyRecord>>({});
  const [missingSet, setMissingSet] = useState<Set<string>>(new Set());
  const [loadingSet, setLoadingSet] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const hydratedRef = useRef(false);
  const pinnedEntriesRef = useRef<StoredPinnedCompany[]>([]);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const abortInFlight = useCallback(() => {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const resolveCins = useCallback(
    async (cinsToResolve: readonly string[]) => {
      const uniqueRequested = Array.from(
        new Set(cinsToResolve.map((cin) => cin.trim().toUpperCase()).filter(Boolean)),
      );

      abortInFlight();

      if (uniqueRequested.length === 0) {
        setLoadingSet(new Set());
        setError(null);
        return;
      }

      const requestId = requestIdRef.current;
      const controller = new AbortController();
      abortRef.current = controller;

      setLoadingSet(new Set(uniqueRequested));
      setError(null);

      try {
        const qs = encodeURIComponent(uniqueRequested.join(","));
        const res = await fetch(`/api/companies/lookup?cins=${qs}`, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(
            `Unable to load pinned company details (HTTP ${res.status}).`,
          );
        }

        const data = (await res.json()) as LookupCompaniesResponse;

        // Discard stale responses superseded by a newer pin/unpin/clear-all.
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        const currentlyPinned = new Set(
          pinnedEntriesRef.current.map((entry) => entry.company_number),
        );
        const requestedSet = new Set(uniqueRequested);
        const missingUpper = new Set(
          data.missing.map((cin) => cin.trim().toUpperCase()),
        );
        const returnedRecords: Record<string, CompanyRecord> = {};
        for (const [cin, record] of Object.entries(data.records)) {
          returnedRecords[cin.trim().toUpperCase()] = record;
        }

        setRecordMap((prev) => {
          const next: Record<string, CompanyRecord> = {};
          // Preserve cached records only for currently pinned CINs not in this request.
          for (const [cin, record] of Object.entries(prev)) {
            if (currentlyPinned.has(cin) && !requestedSet.has(cin)) {
              next[cin] = record;
            }
          }
          // Apply authoritative records returned for requested CINs (excluding any marked missing).
          for (const [cin, record] of Object.entries(returnedRecords)) {
            if (currentlyPinned.has(cin) && !missingUpper.has(cin)) {
              next[cin] = record;
            }
          }
          return next;
        });

        setMissingSet((prev) => {
          const next = new Set<string>();
          for (const cin of prev) {
            if (currentlyPinned.has(cin) && !requestedSet.has(cin)) {
              next.add(cin);
            }
          }
          for (const cin of requestedSet) {
            if (!currentlyPinned.has(cin)) continue;
            if (missingUpper.has(cin) || !(cin in returnedRecords)) {
              next.add(cin);
            }
          }
          return next;
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        if (requestId !== requestIdRef.current) {
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Unable to resolve pinned company details from the server.",
        );
      } finally {
        if (!controller.signal.aborted && requestId === requestIdRef.current) {
          setLoadingSet(new Set());
        }
      }
    },
    [abortInFlight],
  );

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const stored = readPinnedCompanies();
    pinnedEntriesRef.current = stored;

    const frameId = requestAnimationFrame(() => {
      setPinnedEntries(stored);
      if (stored.length > 0) {
        void resolveCins(stored.map((entry) => entry.company_number));
      }
    });

    return () => {
      cancelAnimationFrame(frameId);
      abortInFlight();
    };
  }, [abortInFlight, resolveCins]);

  const isPinned = useCallback(
    (companyNumber: string) => {
      const clean = companyNumber.toUpperCase();
      return pinnedEntries.some((entry) => entry.company_number === clean);
    },
    [pinnedEntries],
  );

  const togglePin = useCallback(
    (company: CompanyRecord) => {
      const clean = company.company_number.toUpperCase();
      const current = pinnedEntriesRef.current;
      const exists = current.some((entry) => entry.company_number === clean);

      if (exists) {
        const next = current.filter((entry) => entry.company_number !== clean);
        pinnedEntriesRef.current = next;
        setPinnedEntries(next);
        writePinnedCompanies(next);

        setRecordMap((prev) => {
          if (!(clean in prev)) return prev;
          const copy = { ...prev };
          delete copy[clean];
          return copy;
        });
        setMissingSet((prev) => {
          if (!prev.has(clean)) return prev;
          const copy = new Set(prev);
          copy.delete(clean);
          return copy;
        });
        setLoadingSet((prev) => {
          if (!prev.has(clean)) return prev;
          const copy = new Set(prev);
          copy.delete(clean);
          return copy;
        });

        // Cancel any in-flight lookup that might still include the unpinned CIN,
        // and re-resolve any remaining pinned CINs cleanly if a lookup was active.
        if (abortRef.current !== null) {
          void resolveCins(next.map((entry) => entry.company_number));
        }
        return;
      }

      if (current.length >= MAX_PINNED_COMPANIES) {
        return;
      }

      // Store ONLY company_number and pinnedAt; NEVER trust client-supplied details.
      const next: StoredPinnedCompany[] = [
        { company_number: clean, pinnedAt: new Date().toISOString() },
        ...current,
      ];
      pinnedEntriesRef.current = next;
      setPinnedEntries(next);
      writePinnedCompanies(next);

      // Clear any stale missing flag for this CIN and resolve authoritatively.
      setMissingSet((prev) => {
        if (!prev.has(clean)) return prev;
        const copy = new Set(prev);
        copy.delete(clean);
        return copy;
      });
      void resolveCins(next.map((entry) => entry.company_number));
    },
    [resolveCins],
  );

  const unpin = useCallback(
    (companyNumber: string) => {
      const clean = companyNumber.toUpperCase();
      const current = pinnedEntriesRef.current;
      const next = current.filter((entry) => entry.company_number !== clean);
      pinnedEntriesRef.current = next;
      setPinnedEntries(next);
      writePinnedCompanies(next);

      setRecordMap((prev) => {
        if (!(clean in prev)) return prev;
        const copy = { ...prev };
        delete copy[clean];
        return copy;
      });
      setMissingSet((prev) => {
        if (!prev.has(clean)) return prev;
        const copy = new Set(prev);
        copy.delete(clean);
        return copy;
      });
      setLoadingSet((prev) => {
        if (!prev.has(clean)) return prev;
        const copy = new Set(prev);
        copy.delete(clean);
        return copy;
      });

      if (abortRef.current !== null) {
        void resolveCins(next.map((entry) => entry.company_number));
      }
    },
    [resolveCins],
  );

  const clearAll = useCallback(() => {
    abortInFlight();
    pinnedEntriesRef.current = [];
    setPinnedEntries([]);
    setRecordMap({});
    setMissingSet(new Set());
    setLoadingSet(new Set());
    setError(null);
    clearPinnedCompaniesStorage();
  }, [abortInFlight]);

  const resolvedItems: ResolvedPinnedItem[] = pinnedEntries.map((entry) => {
    if (loadingSet.has(entry.company_number)) {
      return {
        company_number: entry.company_number,
        pinnedAt: entry.pinnedAt,
        company: null,
        status: "loading",
      };
    }
    if (missingSet.has(entry.company_number)) {
      return {
        company_number: entry.company_number,
        pinnedAt: entry.pinnedAt,
        company: null,
        status: "missing",
      };
    }
    const company = recordMap[entry.company_number] ?? null;
    if (company !== null) {
      return {
        company_number: entry.company_number,
        pinnedAt: entry.pinnedAt,
        company,
        status: "resolved",
      };
    }
    return {
      company_number: entry.company_number,
      pinnedAt: entry.pinnedAt,
      company: null,
      status: error ? "missing" : "loading",
    };
  });

  return {
    pinnedEntries,
    resolvedItems,
    isLoading: loadingSet.size > 0,
    error,
    isPinned,
    togglePin,
    unpin,
    clearAll,
  };
}
