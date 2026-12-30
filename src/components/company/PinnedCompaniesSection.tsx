"use client";

import { AlertTriangle, Pin, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { ResolvedPinnedItem } from "@/hooks/usePinnedCompanies";
import { formatIncorporationDate, getStatusStyles } from "@/lib/ui/formatters";
import type { CompanyRecord } from "@/types/company";

interface PinnedCompaniesSectionProps {
  items: readonly ResolvedPinnedItem[];
  isLoading: boolean;
  error: string | null;
  onViewDetails: (company: CompanyRecord, trigger: HTMLElement) => void;
  onUnpin: (companyNumber: string) => void;
  onClearAll: () => void;
}

export function PinnedCompaniesSection({
  items,
  isLoading,
  error,
  onViewDetails,
  onUnpin,
  onClearAll,
}: PinnedCompaniesSectionProps) {
  return (
    <section
      aria-label="Pinned companies"
      className="no-print mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <Pin className="h-4 w-4 text-blue-800" aria-hidden="true" />
          Pinned companies
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
            {items.length}
          </span>
        </h2>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            Clear all pinned
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p className="mt-2.5 text-xs text-slate-500">
          No pinned companies yet. Use the Pin button on any result card to save
          it locally in this browser.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200">
          {items.map((item) => {
            if (item.status === "missing") {
              return (
                <li
                  key={item.company_number}
                  className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/70 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2 text-xs text-amber-900">
                    <AlertTriangle
                      className="h-4 w-4 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      <span className="font-mono font-medium">
                        {item.company_number}
                      </span>{" "}
                      — Record unavailable in the current dataset.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnpin(item.company_number)}
                    aria-label={`Remove unavailable company ${item.company_number}`}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-1 text-xs font-medium text-amber-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </li>
              );
            }

            if (item.status === "loading" || !item.company) {
              return (
                <li
                  key={item.company_number}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs text-slate-500"
                >
                  <span className="font-mono">{item.company_number}</span>
                  <span>{isLoading ? "Loading details…" : "Unavailable"}</span>
                </li>
              );
            }

            const company = item.company;
            return (
              <li
                key={company.company_number}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
              >
                <button
                  type="button"
                  onClick={(e) => onViewDetails(company, e.currentTarget)}
                  className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 hover:text-blue-900">
                      {company.name}
                    </span>
                    <Badge className={getStatusStyles(company.status)}>
                      {company.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                    <span className="font-mono text-slate-800">
                      {company.company_number}
                    </span>{" "}
                    · {company.state} · Inc.{" "}
                    {formatIncorporationDate(company.incorporated)}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onUnpin(company.company_number)}
                  aria-label={`Unpin ${company.name} (${company.company_number})`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Unpin
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
