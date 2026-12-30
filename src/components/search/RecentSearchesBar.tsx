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
      className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5"
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
        <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        Recent searches
      </span>

      <div className="flex flex-1 flex-wrap items-center gap-1.5">
        {recentSearches.map((query) => (
          <button
            key={query.toLowerCase()}
            type="button"
            onClick={() => onSelectQuery(query)}
            className="max-w-[220px] truncate rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-white/30 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            title={query}
          >
            {query}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onClearHistory}
        className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        <Trash2 className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
        Clear history
      </button>
    </div>
  );
}
