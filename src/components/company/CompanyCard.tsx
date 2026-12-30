"use client";

import { GitCompareArrows, Pin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { HighlightedText } from "@/components/ui/HighlightedText";
import {
  formatIncorporationDate,
  getConfidenceStyles,
  getMatchReasonLabel,
  getStatusStyles,
} from "@/lib/ui/formatters";
import {
  isCurrentNameMatchReason,
  isFormerNameMatchReason,
} from "@/lib/ui/matchHighlight";
import type { CompanyRecord } from "@/types/company";
import type { DisplayCompanyResult } from "@/types/searchUi";

interface CompanyCardProps {
  result: DisplayCompanyResult;
  searchQuery?: string;
  isSelected?: boolean;
  isCompared?: boolean;
  compareDisabled?: boolean;
  isPinned?: boolean;
  onSelect: (result: DisplayCompanyResult, trigger: HTMLButtonElement) => void;
  onToggleCompare?: (company: CompanyRecord) => void;
  onTogglePin?: (company: CompanyRecord) => void;
}

/**
 * Compact, high-density enterprise ledger row.
 * Intentionally omits paid-up capital (shown only inside the details modal).
 * Entities are always distinguished by CIN. Secondary Compare / Pin actions
 * sit outside the primary details button for valid HTML and clean Tab order.
 */
export function CompanyCard({
  result,
  searchQuery = "",
  isSelected = false,
  isCompared = false,
  compareDisabled = false,
  isPinned = false,
  onSelect,
  onToggleCompare,
  onTogglePin,
}: CompanyCardProps) {
  const { company, matchReason, confidence } = result;
  const highlightCurrent = isCurrentNameMatchReason(matchReason);
  const highlightFormer = isFormerNameMatchReason(matchReason);

  return (
    <article
      data-selected={isSelected ? "true" : "false"}
      data-company-number={company.company_number}
      className={`group relative transition-colors duration-150 lg:grid lg:grid-cols-[minmax(0,1fr)_172px] lg:items-center lg:gap-3 lg:px-4 ${
        isSelected
          ? "z-[1] bg-blue-50/45 ring-2 ring-inset ring-blue-600 hover:bg-blue-50/70 hover:ring-blue-600"
          : "bg-white ring-1 ring-inset ring-transparent hover:z-[1] hover:bg-slate-50/90 hover:ring-slate-300"
      }`}
    >
      <button
        type="button"
        onClick={(e) => onSelect(result, e.currentTarget)}
        data-company-number={company.company_number}
        aria-current={isSelected ? "true" : undefined}
        className="w-full cursor-pointer px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 lg:grid lg:grid-cols-[minmax(0,1fr)_178px_98px_96px_132px] lg:items-center lg:gap-3 lg:rounded-md lg:px-1 lg:py-3 lg:focus-visible:outline-offset-2"
      >
        {/* Company name + former name + match badge */}
        <span className="block min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
              <HighlightedText
                text={company.name}
                query={searchQuery}
                enabled={highlightCurrent}
              />
            </h3>
            {matchReason && confidence && (
              <Badge className={getConfidenceStyles(confidence)}>
                {getMatchReasonLabel(matchReason)}
              </Badge>
            )}
          </span>

          {highlightFormer && company.old_name && (
            <span className="mt-0.5 block text-xs text-slate-500">
              Previously named{" "}
              <span className="font-medium text-slate-700">
                <HighlightedText
                  text={company.old_name}
                  query={searchQuery}
                  enabled={true}
                />
              </span>
            </span>
          )}
        </span>

        {/* CIN */}
        <span className="mt-1.5 block font-mono text-xs text-slate-700 tabular-nums lg:mt-0">
          <span className="sr-only">CIN: </span>
          {company.company_number}
        </span>

        {/* Mobile inline metadata row; desktop grid columns */}
        <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 lg:contents">
          <span className="lg:text-xs lg:text-slate-600">
            <span className="sr-only">State: </span>
            {company.state}
          </span>

          <span className="tabular-nums lg:text-xs lg:text-slate-600">
            <span className="sr-only">Incorporated: </span>
            <span className="lg:hidden">Inc. </span>
            {formatIncorporationDate(company.incorporated)}
          </span>

          <span>
            <Badge className={getStatusStyles(company.status)}>
              {company.status}
            </Badge>
          </span>
        </span>
      </button>

      {/* Secondary row actions (outside primary button for valid HTML) */}
      {(onToggleCompare || onTogglePin) && (
        <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 px-4 py-2 lg:border-t-0 lg:px-0 lg:py-3">
          {onToggleCompare && (
            <button
              type="button"
              aria-pressed={isCompared}
              aria-label={
                isCompared
                  ? `Remove ${company.name} (${company.company_number}) from comparison`
                  : `Add ${company.name} (${company.company_number}) to comparison`
              }
              disabled={!isCompared && compareDisabled}
              onClick={() => onToggleCompare(company)}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isCompared
                  ? "border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"
                  : compareDisabled
                    ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isCompared ? "In compare" : "Compare"}</span>
            </button>
          )}

          {onTogglePin && (
            <button
              type="button"
              aria-pressed={isPinned}
              aria-label={
                isPinned
                  ? `Unpin ${company.name} (${company.company_number})`
                  : `Pin ${company.name} (${company.company_number})`
              }
              onClick={() => onTogglePin(company)}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isPinned
                  ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isPinned ? "Pinned" : "Pin"}</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
