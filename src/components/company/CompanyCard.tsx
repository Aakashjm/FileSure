"use client";

import { Calendar, ChevronRight, GitCompareArrows, MapPin, Pin } from "lucide-react";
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
  isCompared?: boolean;
  compareDisabled?: boolean;
  isPinned?: boolean;
  onSelect: (result: DisplayCompanyResult, trigger: HTMLButtonElement) => void;
  onToggleCompare?: (company: CompanyRecord) => void;
  onTogglePin?: (company: CompanyRecord) => void;
}

/**
 * Compact company result card. Intentionally omits paid-up capital (shown
 * only inside the details panel). Entities are always distinguished by CIN.
 * Secondary Compare / Pin actions sit outside the primary details button to
 * preserve valid HTML and clean keyboard navigation.
 */
export function CompanyCard({
  result,
  searchQuery = "",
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
    <article className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-blue-300">
      <button
        type="button"
        onClick={(e) => onSelect(result, e.currentTarget)}
        data-company-number={company.company_number}
        className="w-full p-4 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-700"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900 group-hover:text-blue-900">
                <HighlightedText
                  text={company.name}
                  query={searchQuery}
                  enabled={highlightCurrent}
                />
              </h3>
              <Badge className={getStatusStyles(company.status)}>
                {company.status}
              </Badge>
            </div>

            {highlightFormer && company.old_name && (
              <p className="mt-1 text-xs text-slate-600">
                Previously named{" "}
                <span className="font-medium text-slate-800">
                  <HighlightedText
                    text={company.old_name}
                    query={searchQuery}
                    enabled={true}
                  />
                </span>
              </p>
            )}

            <dl className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">CIN</dt>
                <dd className="font-mono text-[12px] font-medium tracking-tight text-slate-800 tabular-nums">
                  {company.company_number}
                </dd>
              </div>
              <div className="flex items-center gap-1">
                <MapPin
                  className="h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <dt className="sr-only">State</dt>
                <dd>{company.state}</dd>
              </div>
              <div className="flex items-center gap-1">
                <Calendar
                  className="h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <dt className="sr-only">Incorporated</dt>
                <dd className="tabular-nums">
                  Inc. {formatIncorporationDate(company.incorporated)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end">
            {matchReason && confidence && (
              <Badge className={getConfidenceStyles(confidence)}>
                {getMatchReasonLabel(matchReason)}
              </Badge>
            )}
            <span className="inline-flex items-center gap-0.5 text-xs font-medium text-blue-800 group-hover:text-blue-900">
              View details
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </button>

      {(onToggleCompare || onTogglePin) && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-2">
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
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isCompared
                  ? "border-blue-300 bg-blue-50 text-blue-900 hover:bg-blue-100"
                  : compareDisabled
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-900"
              }`}
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              {isCompared ? "In compare" : "Compare"}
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
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isPinned
                  ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                  : "border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:text-amber-900"
              }`}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              {isPinned ? "Pinned" : "Pin"}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
