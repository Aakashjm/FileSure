"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  buildSearchQueryString,
  parseUrlSearchState,
} from "@/lib/ui/searchParams";
import type {
  ServerQueryResponse,
  SortOption,
  UrlSearchState,
} from "@/types/searchUi";

const SEARCH_DEBOUNCE_MS = 220;

interface UseSearchUrlStateOptions {
  initialState: UrlSearchState;
  initialResponse: ServerQueryResponse;
}

export interface SearchUrlStateController {
  draftQuery: string;
  urlState: UrlSearchState;
  response: ServerQueryResponse;
  isLoading: boolean;
  serverError: string | null;
  setDraftQuery: (value: string) => void;
  submitQuery: (overrideQuery?: string) => void;
  setStateFilter: (state: string) => void;
  setStatusFilter: (status: string) => void;
  setSortOption: (sort: SortOption) => void;
  clearFilters: () => void;
  resetAll: () => void;
  applyDidYouMean: (suggestion: string) => void;
  retryLastRequest: () => void;
}

export function useSearchUrlState({
  initialState,
  initialResponse,
}: UseSearchUrlStateOptions): SearchUrlStateController {
  const [urlState, setUrlState] = useState<UrlSearchState>(initialState);
  const [draftQuery, setDraftQueryState] = useState<string>(initialState.q);
  const [response, setResponse] = useState<ServerQueryResponse>(initialResponse);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const urlStateRef = useRef<UrlSearchState>(initialState);

  useEffect(() => {
    urlStateRef.current = urlState;
  }, [urlState]);

  const cancelPending = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const syncBrowserUrl = useCallback(
    (nextState: UrlSearchState, mode: "push" | "replace") => {
      if (typeof window === "undefined") return;
      const queryString = buildSearchQueryString(nextState);
      const currentQueryString = window.location.search.startsWith("?")
        ? window.location.search.slice(1)
        : window.location.search;

      if (queryString === currentQueryString) return;

      const nextUrl =
        queryString.length > 0
          ? `${window.location.pathname}?${queryString}`
          : window.location.pathname;

      if (mode === "push") {
        window.history.pushState(null, "", nextUrl);
      } else {
        window.history.replaceState(null, "", nextUrl);
      }
    },
    [],
  );

  const executeQuery = useCallback(
    async (
      nextState: UrlSearchState,
      historyMode: "push" | "replace" | "none",
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setUrlState(nextState);
      urlStateRef.current = nextState;

      if (historyMode !== "none") {
        syncBrowserUrl(nextState, historyMode);
      }

      setIsLoading(true);
      setServerError(null);

      try {
        const qs = buildSearchQueryString(nextState);
        const endpoint = qs.length > 0 ? `/api/companies?${qs}` : "/api/companies";
        const res = await fetch(endpoint, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Server responded with HTTP ${res.status}.`);
        }

        const data = (await res.json()) as ServerQueryResponse;
        if (controller.signal.aborted) return;
        setResponse(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while searching companies.";
        setServerError(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [syncBrowserUrl],
  );

  // Sync UI state cleanly when user uses browser Back / Forward buttons.
  useEffect(() => {
    const handlePopState = () => {
      cancelPending();
      const parsed = parseUrlSearchState(
        new URLSearchParams(window.location.search),
      );
      setDraftQueryState(parsed.state.q);
      void executeQuery(parsed.state, "none");
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      cancelPending();
      abortRef.current?.abort();
    };
  }, [cancelPending, executeQuery]);

  const setDraftQuery = useCallback(
    (value: string) => {
      setDraftQueryState(value);
      cancelPending();

      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        const nextState: UrlSearchState = {
          ...urlStateRef.current,
          q: value,
        };
        void executeQuery(nextState, "replace");
      }, SEARCH_DEBOUNCE_MS);
    },
    [cancelPending, executeQuery],
  );

  const submitQuery = useCallback(
    (overrideQuery?: string) => {
      cancelPending();
      const queryValue = overrideQuery !== undefined ? overrideQuery : draftQuery;
      setDraftQueryState(queryValue);
      const nextState: UrlSearchState = {
        ...urlStateRef.current,
        q: queryValue,
      };
      void executeQuery(nextState, "push");
    },
    [cancelPending, draftQuery, executeQuery],
  );

  const setStateFilter = useCallback(
    (state: string) => {
      cancelPending();
      const nextState: UrlSearchState = {
        ...urlStateRef.current,
        q: draftQuery,
        state,
      };
      void executeQuery(nextState, "push");
    },
    [cancelPending, draftQuery, executeQuery],
  );

  const setStatusFilter = useCallback(
    (status: string) => {
      cancelPending();
      const nextState: UrlSearchState = {
        ...urlStateRef.current,
        q: draftQuery,
        status,
      };
      void executeQuery(nextState, "push");
    },
    [cancelPending, draftQuery, executeQuery],
  );

  const setSortOption = useCallback(
    (sort: SortOption) => {
      cancelPending();
      const nextState: UrlSearchState = {
        ...urlStateRef.current,
        q: draftQuery,
        sort,
      };
      void executeQuery(nextState, "push");
    },
    [cancelPending, draftQuery, executeQuery],
  );

  const clearFilters = useCallback(() => {
    cancelPending();
    const nextState: UrlSearchState = {
      ...urlStateRef.current,
      q: draftQuery,
      state: "",
      status: "",
    };
    void executeQuery(nextState, "push");
  }, [cancelPending, draftQuery, executeQuery]);

  const resetAll = useCallback(() => {
    cancelPending();
    setDraftQueryState("");
    const nextState: UrlSearchState = {
      q: "",
      state: "",
      status: "",
      sort: "relevance",
    };
    void executeQuery(nextState, "push");
  }, [cancelPending, executeQuery]);

  const applyDidYouMean = useCallback(
    (suggestion: string) => {
      cancelPending();
      setDraftQueryState(suggestion);
      const nextState: UrlSearchState = {
        ...urlStateRef.current,
        q: suggestion,
      };
      void executeQuery(nextState, "push");
    },
    [cancelPending, executeQuery],
  );

  const retryLastRequest = useCallback(() => {
    cancelPending();
    void executeQuery(urlStateRef.current, "none");
  }, [cancelPending, executeQuery]);

  return {
    draftQuery,
    urlState,
    response,
    isLoading,
    serverError,
    setDraftQuery,
    submitQuery,
    setStateFilter,
    setStatusFilter,
    setSortOption,
    clearFilters,
    resetAll,
    applyDidYouMean,
    retryLastRequest,
  };
}
