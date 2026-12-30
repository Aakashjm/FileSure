"use client";

import { GitCompareArrows, X } from "lucide-react";
import { MAX_COMPARISON_COUNT } from "@/hooks/useComparison";
import type { CompanyRecord } from "@/types/company";

interface ComparisonBarProps {
  selectedCompanies: readonly CompanyRecord[];
  limitMessage: string | null;
  onRemove: (companyNumber: string) => void;
  onClearAll: () => void;
  onOpenComparison: (trigger: HTMLElement) => void;
}

export function ComparisonBar({
  selectedCompanies,
  limitMessage,
  onRemove,
  onClearAll,
  onOpenComparison,
}: ComparisonBarProps) {
  if (selectedCompanies.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Company comparison selection"
      className="no-print sticky bottom-3 z-40 mt-6 rounded-2xl border border-blue-200 bg-white p-3.5 shadow-lg"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-900 tabular-nums">
              Compare ({selectedCompanies.length} / {MAX_COMPARISON_COUNT})
            </span>
            {selectedCompanies.map((company) => (
              <span
                key={company.company_number}
                className="inline-flex max-w-full items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-800"
              >
                <span className="max-w-[160px] truncate font-medium">
                  {company.name}
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {company.company_number.slice(-6)}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(company.company_number)}
                  aria-label={`Remove ${company.name} (${company.company_number}) from comparison`}
                  className="rounded text-slate-400 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          {limitMessage && (
            <p role="status" className="mt-1.5 text-xs font-medium text-amber-800">
              {limitMessage}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={(e) => onOpenComparison(e.currentTarget)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-800 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
            Compare companies
          </button>
        </div>
      </div>
    </div>
  );
}
