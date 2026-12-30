"use client";

import { useState } from "react";
import { Check, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { COMPANY_STATUSES, STATE_TO_CIN_CODE } from "@/types/company";
import { SORT_OPTION_LABELS } from "@/lib/ui/formatters";
import { SORT_OPTIONS, type SortOption } from "@/types/searchUi";

const CANONICAL_STATES = Object.keys(STATE_TO_CIN_CODE).sort((a, b) =>
  a.localeCompare(b),
);

interface FilterBarProps {
  selectedState: string;
  selectedStatus: string;
  onStateChange: (state: string) => void;
  onStatusChange: (status: string) => void;
  onClearFilters: () => void;
}

/**
 * Integrated left filter rail inspired by modern discovery dashboards.
 * Sits directly on the light workspace surface on desktop and collapses
 * into an accessible disclosure panel on tablet and mobile viewports.
 */
export function FilterBar({
  selectedState,
  selectedStatus,
  onStateChange,
  onStatusChange,
  onClearFilters,
}: FilterBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeCount =
    (selectedState.length > 0 ? 1 : 0) + (selectedStatus.length > 0 ? 1 : 0);
  const hasActiveFilters = activeCount > 0;

  return (
    <aside aria-label="Company filters" className="w-full">
      {/* Mobile / tablet collapsible trigger */}
      <button
        type="button"
        aria-expanded={mobileOpen}
        aria-controls="company-filters-panel"
        onClick={() => setMobileOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:hidden"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-slate-500"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>Filters</span>
          {activeCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-medium text-white tabular-nums">
              {activeCount}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-500 transition-transform ${
            mobileOpen ? "rotate-180" : ""
          }`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {/* Filter content */}
      <div
        id="company-filters-panel"
        className={`${
          mobileOpen
            ? "mt-2 block rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            : "hidden"
        } space-y-5 lg:mt-0 lg:block lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:pr-4 lg:shadow-none`}
      >
        {/* Header row */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
            {activeCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 text-xs font-medium text-white tabular-nums">
                {activeCount}
              </span>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="cursor-pointer rounded text-xs font-medium text-rose-600 transition-colors hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Status quick-select list styled like the reference checkbox rail */}
        <div>
          <p className="mb-2.5 text-xs font-semibold text-slate-700">
            Status quick select
          </p>
          <div className="space-y-1.5">
            {COMPANY_STATUSES.map((status) => {
              const checked = selectedStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => onStatusChange(checked ? "" : status)}
                  className="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg py-1 text-left text-sm transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <span
                    className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
                      checked
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white group-hover:border-slate-400"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />}
                  </span>
                  <span
                    className={
                      checked
                        ? "font-medium text-slate-900"
                        : "text-slate-600 group-hover:text-slate-900"
                    }
                  >
                    {status}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accessible canonical selects */}
        <div className="space-y-4 border-t border-slate-200/80 pt-4">
          <div>
            <label
              htmlFor="filter-state"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              State
            </label>
            <select
              id="filter-state"
              name="state"
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className="block h-9 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-2xs transition-colors hover:border-slate-300 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-600"
            >
              <option value="">All states</option>
              {selectedState.length > 0 &&
                !CANONICAL_STATES.includes(selectedState) && (
                  <option value={selectedState}>
                    {selectedState} (invalid)
                  </option>
                )}
              {CANONICAL_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-status"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Company status
            </label>
            <select
              id="filter-status"
              name="status"
              value={selectedStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              className="block h-9 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-2xs transition-colors hover:border-slate-300 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-600"
            >
              <option value="">All statuses</option>
              {selectedStatus.length > 0 &&
                !(COMPANY_STATUSES as readonly string[]).includes(
                  selectedStatus,
                ) && (
                  <option value={selectedStatus}>
                    {selectedStatus} (invalid)
                  </option>
                )}
              {COMPANY_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="border-t border-slate-200/80 pt-4">
            <p className="mb-2 text-xs font-medium text-slate-500">
              Active filters
            </p>
            <div className="flex flex-wrap gap-1.5">
              {selectedState.length > 0 && (
                <button
                  type="button"
                  onClick={() => onStateChange("")}
                  aria-label={`Remove state filter ${selectedState}`}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
                >
                  <span>{selectedState}</span>
                  <X className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
              {selectedStatus.length > 0 && (
                <button
                  type="button"
                  onClick={() => onStatusChange("")}
                  aria-label={`Remove status filter ${selectedStatus}`}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
                >
                  <span>{selectedStatus}</span>
                  <X className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

interface SortOrderControlProps {
  selectedSort: SortOption;
  onSortChange: (sort: SortOption) => void;
}

export function SortOrderControl({
  selectedSort,
  onSortChange,
}: SortOrderControlProps) {
  return (
    <div className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white pl-3.5 pr-2 shadow-2xs transition-colors hover:border-slate-300">
      <label
        htmlFor="sort-order"
        className="shrink-0 text-xs font-medium text-slate-500"
      >
        Sort order
      </label>
      <select
        id="sort-order"
        name="sort"
        value={selectedSort}
        onChange={(e) => onSortChange(e.target.value as SortOption)}
        className="block h-full cursor-pointer bg-transparent pr-1 text-xs font-semibold text-slate-900 focus:outline-none"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {SORT_OPTION_LABELS[option]}
          </option>
        ))}
      </select>
    </div>
  );
}
