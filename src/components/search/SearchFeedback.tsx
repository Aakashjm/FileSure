"use client";

import { AlertCircle, FilterX, SearchX } from "lucide-react";
import type { ServerQueryResponse } from "@/types/searchUi";

interface SearchFeedbackProps {
  response: ServerQueryResponse;
  serverError: string | null;
  onRetry: () => void;
  onClearFilters: () => void;
  onResetAll: () => void;
  onApplyDidYouMean: (suggestion: string) => void;
}

export function SearchFeedback({
  response,
  serverError,
  onRetry,
  onClearFilters,
  onResetAll,
  onApplyDidYouMean,
}: SearchFeedbackProps) {
  if (serverError) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-slate-900"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-rose-900">
              Unable to complete search
            </h2>
            <p className="mt-1 text-sm text-rose-800">{serverError}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="h-8 rounded-md bg-rose-700 px-3 text-xs font-medium text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={onResetAll}
                className="h-8 rounded-md border border-rose-300 bg-white px-3 text-xs font-medium text-rose-900 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
              >
                Browse all companies
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (response.kind === "validation_error") {
    const titleByCode = {
      EMPTY_QUERY: "Enter a search term",
      WHITESPACE_ONLY: "Search query is empty",
      SYMBOL_ONLY: "Search query contains only symbols",
      QUERY_TOO_LONG: "Search query is too long",
      MALFORMED_CIN: "Invalid CIN format",
      INVALID_FILTER: "Invalid filter parameter",
      INVALID_SORT: "Invalid sort parameter",
    } as const;

    const isFilterError = response.code === "INVALID_FILTER";

    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-slate-900"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-amber-950">
              {titleByCode[response.code]}
            </h2>
            <p className="mt-1 text-sm text-amber-900">{response.message}</p>
            {response.code === "MALFORMED_CIN" && (
              <p className="mt-2 text-xs text-amber-800">
                A valid CIN has 21 characters: listing status (L/U), 5-digit
                activity code, 2-letter state code (Telangana uses TG), 4-digit
                year, 3-letter company type, and 6-digit sequence.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {isFilterError && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="h-8 rounded-md bg-amber-800 px-3 text-xs font-medium text-white hover:bg-amber-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={onResetAll}
                className="h-8 rounded-md border border-amber-300 bg-white px-3 text-xs font-medium text-amber-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
              >
                Reset search &amp; browse all
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (response.kind === "empty") {
    const isFilterEmpty =
      response.emptyReason === "filtered_out" ||
      response.emptyReason === "filtered_browse_empty";

    return (
      <div
        role="status"
        className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          {isFilterEmpty ? (
            <FilterX className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <SearchX className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          )}
        </div>

        <h2 className="mt-3 text-base font-semibold text-slate-900">
          {isFilterEmpty
            ? "No results match these filters"
            : "No matching companies"}
        </h2>
        <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
          {response.message}
        </p>

        {response.didYouMean && (
          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm text-blue-950">
            <span>Did you mean</span>
            <button
              type="button"
              onClick={() => onApplyDidYouMean(response.didYouMean!.suggestion)}
              className="font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {response.didYouMean.suggestion}
            </button>
            <span>?</span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {isFilterEmpty && (
            <button
              type="button"
              onClick={onClearFilters}
              className="h-9 cursor-pointer rounded-full bg-blue-600 px-5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Clear filters
            </button>
          )}
          <button
            type="button"
            onClick={onResetAll}
            className="h-9 cursor-pointer rounded-full border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Browse all {response.meta.totalDatasetCount} companies
          </button>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Try a shorter company name, a former name, abbreviations like Pvt Ltd,
          or a 21-character CIN.
        </p>
      </div>
    );
  }

  return null;
}
