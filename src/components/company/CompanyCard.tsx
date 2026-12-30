"use client";

import {
  Building2,
  Calendar,
  GitCompareArrows,
  MapPin,
  Pin,
} from "lucide-react";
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
import type { CompanyRecord, CompanyStatus } from "@/types/company";
import type { DisplayCompanyResult } from "@/types/searchUi";

function getEntityTileStyles(status: CompanyStatus): string {
  switch (status) {
    case "Active":
      return "bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100";
    case "Amalgamated":
      return "bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100";
    case "Strike Off":
      return "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100";
    case "Under Liquidation":
      return "bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100";
  }
}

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
 * Reference-inspired company discovery card for the responsive 3-column grid.
 * Intentionally omits paid-up capital (shown only inside the details modal).
 * Entities are always distinguished by unique CIN; Pin and Compare actions sit
 * outside the primary details button for valid HTML and clean Tab order.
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
      className={`group relative flex h-full flex-col rounded-2xl border transition-all duration-150 ${
        isSelected
          ? "filesure-card-selected z-[1] border-blue-600 bg-blue-50/40 ring-2 ring-inset ring-blue-600"
          : "filesure-card border-slate-200/85 bg-white hover:-translate-y-0.5 hover:border-slate-300"
      }`}
    >
      {/* Top-right Pin icon button (mirrors reference bookmark/save slot) */}
      {onTogglePin && (
        <button
          type="button"
          aria-pressed={isPinned}
          aria-label={
            isPinned
              ? `Unpin ${company.name} (${company.company_number})`
              : `Pin ${company.name} (${company.company_number})`
          }
          title={isPinned ? "Unpin company" : "Pin company"}
          onClick={() => onTogglePin(company)}
          className={`absolute top-3.5 right-3.5 z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            isPinned
              ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200 hover:bg-amber-100"
              : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          }`}
        >
          <Pin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}

      {/* Primary clickable card body */}
      <button
        type="button"
        onClick={(e) => onSelect(result, e.currentTarget)}
        data-company-number={company.company_number}
        aria-current={isSelected ? "true" : undefined}
        className="flex flex-1 cursor-pointer flex-col rounded-t-2xl p-4 pb-3 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600"
      >
        {/* Entity icon + Name + CIN */}
        <span className="flex items-start gap-3 pr-9">
          <span
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${getEntityTileStyles(
              company.status,
            )}`}
            aria-hidden="true"
          >
            <Building2 className="h-4.5 w-4.5" strokeWidth={1.75} />
          </span>

          <span className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-[14.5px] leading-snug font-semibold text-slate-900 transition-colors group-hover:text-blue-700">
              <HighlightedText
                text={company.name}
                query={searchQuery}
                enabled={highlightCurrent}
              />
            </h3>
            <span className="mt-1 block truncate font-mono text-[11.5px] text-slate-500 tabular-nums">
              <span className="sr-only">CIN: </span>
              {company.company_number}
            </span>
          </span>
        </span>

        {/* Status & optional match confidence pills */}
        <span className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge className={`rounded-full ${getStatusStyles(company.status)}`}>
            {company.status}
          </Badge>
          {matchReason && confidence && (
            <Badge
              className={`rounded-full ${getConfidenceStyles(confidence)}`}
            >
              {getMatchReasonLabel(matchReason)}
            </Badge>
          )}
        </span>

        {/* Former name highlight when applicable */}
        {highlightFormer && company.old_name && (
          <span className="mt-2.5 block rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs leading-snug text-slate-600">
            Previously named{" "}
            <span className="font-medium text-slate-800">
              <HighlightedText
                text={company.old_name}
                query={searchQuery}
                enabled={true}
              />
            </span>
          </span>
        )}

        {/* Metadata row pinned neatly toward bottom */}
        <span className="mt-auto flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-3.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="sr-only">State: </span>
            <span>{company.state}</span>
          </span>

          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="sr-only">Incorporated: </span>
            <span>Inc. {formatIncorporationDate(company.incorporated)}</span>
          </span>
        </span>
      </button>

      {/* Card footer with Compare action */}
      {onToggleCompare && (
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5">
          <span className="text-[11px] font-medium text-slate-400">
            {isSelected ? "Selected" : "Click to inspect"}
          </span>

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
            className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              isCompared
                ? "cursor-pointer border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"
                : compareDisabled
                  ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                  : "cursor-pointer border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            <GitCompareArrows
              className="h-3.5 w-3.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{isCompared ? "In compare" : "Compare"}</span>
          </button>
        </div>
      )}
    </article>
  );
}
