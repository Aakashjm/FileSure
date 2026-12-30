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
      id="recent-searches-bar"
      aria-label="Recent searches"
      className="mt-3 flex flex-wrap items-center gap-2"
    >
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Recent searches
      </span>

      <div className="flex flex-1 flex-wrap items-center gap-1.5">
        {recentSearches.map((query) => (
          <button
            key={query.toLowerCase()}
            type="button"
            onClick={() => onSelectQuery(query)}
            className="max-w-[220px] truncate rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            title={query}
          >
            {query}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onClearHistory}
        className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <Trash2 className="h-3 w-3" aria-hidden="true" />
        Clear history
      </button>
    </div>
  );
}
