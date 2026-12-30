"use client";

import { useRef } from "react";
import { Loader2, MapPin, Search, X } from "lucide-react";
import { MAX_QUERY_LENGTH } from "@/lib/search/searchNormalize";
import { STATE_TO_CIN_CODE } from "@/types/company";

const CANONICAL_STATES = Object.keys(STATE_TO_CIN_CODE).sort((a, b) =>
  a.localeCompare(b),
);

interface SearchBarProps {
  value: string;
  selectedState: string;
  isLoading: boolean;
  onChange: (value: string) => void;
  onStateChange: (state: string) => void;
  onSubmit: (overrideQuery?: string) => void;
  onClear: () => void;
}

export function SearchBar({
  value,
  selectedState,
  isLoading,
  onChange,
  onStateChange,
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
      <label htmlFor="company-search-input" className="sr-only">
        Search by company name, former name, or CIN
      </label>

      <div
        className={`flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl transition-shadow md:flex-row md:items-center md:gap-0 md:rounded-full md:p-1.5 ${
          isOverLimit
            ? "ring-2 ring-rose-400"
            : "focus-within:ring-2 focus-within:ring-blue-500"
        }`}
      >
        {/* Primary search input */}
        <div className="relative flex min-w-0 flex-[1.5] items-center">
          <span className="pointer-events-none flex items-center pl-3.5 text-slate-400 md:pl-4">
            {isLoading ? (
              <Loader2
                className="h-4.5 w-4.5 animate-spin text-blue-600 motion-reduce:animate-none"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <Search
                className="h-4.5 w-4.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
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
            placeholder="Name, former name, or CIN"
            aria-describedby="company-search-help"
            aria-invalid={isOverLimit || undefined}
            className="block h-11 w-full min-w-0 bg-transparent pl-3 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none md:h-12"
          />

          {value.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClear();
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="absolute right-2 inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-600"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Reference-style divider & inline state quick filter */}
        <div
          aria-hidden="true"
          className="hidden h-7 w-px bg-slate-200 md:mx-2 md:block"
        />

        <div className="relative flex min-w-0 items-center border-t border-slate-100 pt-2 md:w-[230px] md:shrink-0 md:border-t-0 md:pt-0 lg:w-[250px]">
          <MapPin
            className="pointer-events-none ml-3.5 h-4.5 w-4.5 shrink-0 text-slate-400 md:ml-2"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <select
            aria-label="Quick state filter"
            value={selectedState}
            onChange={(e) => onStateChange(e.target.value)}
            className="block h-10 w-full cursor-pointer bg-transparent px-2.5 pr-4 text-sm text-slate-700 focus:outline-none md:h-12"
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

        {/* Primary Search CTA */}
        <button
          type="submit"
          className="inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center rounded-xl bg-blue-600 px-8 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 md:ml-2 md:h-12 md:w-auto md:rounded-full"
        >
          Search
        </button>
      </div>

      <div
        id="company-search-help"
        className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400"
      >
        <span>
          Supports abbreviations (Pvt, Ltd, Co, LLP), spelling mistakes, former
          names, and 21-character CINs. Telangana uses state code TG.
        </span>
        {showCharCounter && (
          <span
            className={
              isOverLimit ? "font-medium text-rose-300" : "text-slate-300"
            }
          >
            {value.length} / {MAX_QUERY_LENGTH} characters
          </span>
        )}
      </div>
    </form>
  );
}
