"use client";

import { useRef } from "react";
import { Loader2, Search, X } from "lucide-react";
import { MAX_QUERY_LENGTH } from "@/lib/search/searchNormalize";

interface SearchBarProps {
  value: string;
  isLoading: boolean;
  onChange: (value: string) => void;
  onSubmit: (overrideQuery?: string) => void;
  onClear: () => void;
}

export function SearchBar({
  value,
  isLoading,
  onChange,
  onSubmit,
  onClear,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isOverLimit = value.length > MAX_QUERY_LENGTH;
  const showCharCounter = value.length >= 80;

  return (
    <form
      role="search"
      aria-label="Search Indian companies"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="w-full"
    >
      <label
        htmlFor="company-search-input"
        className="mb-1.5 block text-sm font-medium text-slate-800"
      >
        Search by company name, former name, or CIN
      </label>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            {isLoading ? (
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
          </span>

          <input
            ref={inputRef}
            id="company-search-input"
            name="q"
            type="search"
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="e.g. Manthan Logistics, Everline Foods Pvt Ltd, or U16488TG1997PTC100685"
            aria-describedby="company-search-help"
            aria-invalid={isOverLimit || undefined}
            className={`block w-full rounded-lg border bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 ${
              isOverLimit
                ? "border-rose-400 focus-visible:outline-rose-600"
                : "border-slate-300 hover:border-slate-400 focus-visible:border-blue-700 focus-visible:outline-blue-700"
            }`}
          />

          {value.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClear();
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Search
        </button>
      </div>

      <div
        id="company-search-help"
        className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"
      >
        <span>
          Supports abbreviations (Pvt, Ltd, Co, LLP), minor spelling mistakes,
          former names, and 21-character CINs (Telangana uses TG).
        </span>
        {showCharCounter && (
          <span
            className={
              isOverLimit ? "font-medium text-rose-700" : "text-slate-500"
            }
          >
            {value.length} / {MAX_QUERY_LENGTH} characters
          </span>
        )}
      </div>
    </form>
  );
}
