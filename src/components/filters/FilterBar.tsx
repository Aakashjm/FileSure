"use client";

import { RotateCcw } from "lucide-react";
import { COMPANY_STATUSES, STATE_TO_CIN_CODE } from "@/types/company";
import { SORT_OPTION_LABELS } from "@/lib/ui/formatters";
import { SORT_OPTIONS, type SortOption } from "@/types/searchUi";

const CANONICAL_STATES = Object.keys(STATE_TO_CIN_CODE).sort((a, b) =>
  a.localeCompare(b),
);

interface FilterBarProps {
  selectedState: string;
  selectedStatus: string;
  selectedSort: SortOption;
  isBrowseMode: boolean;
  sortOverridesRelevance: boolean;
  onStateChange: (state: string) => void;
  onStatusChange: (status: string) => void;
  onSortChange: (sort: SortOption) => void;
  onClearFilters: () => void;
}

export function FilterBar({
  selectedState,
  selectedStatus,
  selectedSort,
  isBrowseMode,
  sortOverridesRelevance,
  onStateChange,
  onStatusChange,
  onSortChange,
  onClearFilters,
}: FilterBarProps) {
  const hasActiveFilters =
    selectedState.length > 0 || selectedStatus.length > 0;

  return (
    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="min-w-[170px] flex-1">
        <label
          htmlFor="filter-state"
          className="mb-1 block text-xs font-medium text-slate-700"
        >
          State
        </label>
        <select
          id="filter-state"
          name="state"
          value={selectedState}
          onChange={(e) => onStateChange(e.target.value)}
          className="block h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-600"
        >
          <option value="">All states</option>
          {selectedState.length > 0 &&
            !CANONICAL_STATES.includes(selectedState) && (
              <option value={selectedState}>{selectedState} (invalid)</option>
            )}
          {CANONICAL_STATES.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[170px] flex-1">
        <label
          htmlFor="filter-status"
          className="mb-1 block text-xs font-medium text-slate-700"
        >
          Company status
        </label>
        <select
          id="filter-status"
          name="status"
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          className="block h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-600"
        >
          <option value="">All statuses</option>
          {selectedStatus.length > 0 &&
            !(COMPANY_STATUSES as readonly string[]).includes(
              selectedStatus,
            ) && (
              <option value={selectedStatus}>{selectedStatus} (invalid)</option>
            )}
          {COMPANY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[190px] flex-1">
        <label
          htmlFor="sort-order"
          className="mb-1 block text-xs font-medium text-slate-700"
        >
          Sort order
        </label>
        <select
          id="sort-order"
          name="sort"
          value={selectedSort}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="block h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-600"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {SORT_OPTION_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Clear filters
        </button>
      )}

      {!isBrowseMode && sortOverridesRelevance && (
        <p className="w-full text-xs text-slate-600">
          Showing results sorted by{" "}
          <span className="font-medium text-slate-900">
            {SORT_OPTION_LABELS[selectedSort]}
          </span>
          . Switch back to{" "}
          <button
            type="button"
            onClick={() => onSortChange("relevance")}
            className="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Relevance (default)
          </button>{" "}
          to prioritize exact CIN, current-name, and former-name matches.
        </p>
      )}
    </div>
  );
}
