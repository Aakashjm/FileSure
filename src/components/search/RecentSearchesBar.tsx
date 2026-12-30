"use client";

import { Clock, Trash2 } from "lucide-react";

interface RecentSearchesBarProps {
  recentSearches: readonly string[];
  onSelectQuery: (query: string) => void;
  onClearHistory: () => void;
}

export function RecentSearchesBar({
  recentSearches,
  onSelectQuery,
  onClearHistory,
}: RecentSearchesBarProps) {
  if (recentSearches.length === 0) return null;

  return (
    <div
      aria-label="Recent searches"
      className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"
    >
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Recent:
      </span>

      <div className="flex flex-1 flex-wrap items-center gap-1.5">
        {recentSearches.map((query) => (
          <button
            key={query.toLowerCase()}
            type="button"
            onClick={() => onSelectQuery(query)}
            className="max-w-[220px] truncate rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            title={query}
          >
            {query}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onClearHistory}
        className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        <Trash2 className="h-3 w-3" aria-hidden="true" />
        Clear history
      </button>
    </div>
  );
}
