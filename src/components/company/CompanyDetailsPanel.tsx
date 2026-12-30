"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Building2,
  Calendar,
  Hash,
  History,
  Info,
  MapPin,
  Printer,
  ShieldCheck,
  X,
} from "lucide-react";
import { CompanyPrintSummary } from "@/components/company/CompanyPrintSummary";
import { Badge } from "@/components/ui/Badge";
import { Tooltip } from "@/components/ui/Tooltip";
import {
  formatIncorporationDate,
  formatInrCurrency,
  getConfidenceStyles,
  getMatchReasonLabel,
  getStatusStyles,
} from "@/lib/ui/formatters";
import { getMatchDiagnosticExplanation } from "@/lib/ui/matchHighlight";
import type { DisplayCompanyResult } from "@/types/searchUi";

interface CompanyDetailsPanelProps {
  result: DisplayCompanyResult | null;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const PAID_UP_CAPITAL_TOOLTIP_TEXT =
  "Paid-up capital is the total amount of money shareholders have actually paid to the company for issued shares.";

function PaidUpCapitalRow({ amount }: { amount: number }) {
  const tooltipId = useId();
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);

  return (
    <div className="px-4 py-3.5">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <span>Paid-up capital</span>
        <Tooltip
          label="About paid-up capital"
          content={PAID_UP_CAPITAL_TOOLTIP_TEXT}
          open={isTooltipOpen}
          onOpenChange={setIsTooltipOpen}
          tooltipId={tooltipId}
          renderBubble={false}
        />
      </dt>
      <dd
        data-testid="paid-up-capital-amount"
        className="mt-1 text-base font-semibold text-slate-900 tabular-nums"
      >
        {formatInrCurrency(amount)}
      </dd>
      {isTooltipOpen && (
        <div
          id={tooltipId}
          role="tooltip"
          className="mt-2.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs leading-relaxed font-normal text-slate-100 shadow-sm"
        >
          {PAID_UP_CAPITAL_TOOLTIP_TEXT}
        </div>
      )}
    </div>
  );
}

/**
 * Accessible slide-over dialog displaying full company record details.
 * - Moves focus into the panel on open
 * - Traps Tab / Shift+Tab focus while open
 * - Closes on Escape or backdrop click
 * - Leaves search, filters, sort order, URL, and scroll position untouched
 */
export function CompanyDetailsPanel({
  result,
  onClose,
}: CompanyDetailsPanelProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!result) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus inside the dialog immediately after mount.
    const rafId = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // Allow nested interactive controls (e.g. open tooltips) to consume Escape first.
        if (event.defaultPrevented) return;
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !panelRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !panelRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [result, onClose]);

  if (!result) return null;

  const { company, matchReason, confidence, fuseScore, expandedQueryUsed } =
    result;

  return (
    <>
      <div className="no-print fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
      />

      {/* Slide-over dialog */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={getStatusStyles(company.status)}>
                {company.status}
              </Badge>
              {matchReason && confidence && (
                <Badge className={getConfidenceStyles(confidence)}>
                  {matchReason === "exact_cin"
                    ? "Exact CIN"
                    : `${confidence} · ${getMatchReasonLabel(matchReason)}`}
                </Badge>
              )}
            </div>
            <h2
              id={titleId}
              className="mt-2.5 text-xl font-semibold leading-snug text-slate-900"
            >
              {company.name}
            </h2>
            <p
              id={descriptionId}
              className="mt-1 font-mono text-xs text-slate-600 tabular-nums"
            >
              CIN: {company.company_number}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close company details"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <section aria-label="Company master details">
            <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50">
              <div className="flex items-start gap-3 px-4 py-3.5">
                <Building2
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-medium text-slate-500">
                    Current company name
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-900">
                    {company.name}
                  </dd>
                </div>
              </div>

              {company.old_name !== null && (
                <div className="flex items-start gap-3 px-4 py-3.5">
                  <History
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs font-medium text-slate-500">
                      Former name
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium text-slate-900">
                      {company.old_name}
                    </dd>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 px-4 py-3.5">
                <Hash
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-medium text-slate-500">
                    Company Identification Number (CIN)
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm font-medium text-slate-900 tabular-nums">
                    {company.company_number}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 px-4 py-3.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-medium text-slate-500">
                    Registered state
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-900">
                    {company.state}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 px-4 py-3.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-medium text-slate-500">
                    Company status
                  </dt>
                  <dd className="mt-1">
                    <Badge className={getStatusStyles(company.status)}>
                      {company.status}
                    </Badge>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 px-4 py-3.5">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <dt className="text-xs font-medium text-slate-500">
                    Incorporation date
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-900 tabular-nums">
                    {formatIncorporationDate(company.incorporated)}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      ({company.incorporated})
                    </span>
                  </dd>
                </div>
              </div>

              <PaidUpCapitalRow
                key={company.company_number}
                amount={company.paid_up_capital_inr}
              />
            </dl>
          </section>

          {matchReason && confidence && (
            <section
              aria-label="Search match diagnostics"
              className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Info className="h-3.5 w-3.5 text-blue-800" aria-hidden="true" />
                <span>Match diagnostics</span>
                <Badge className={getConfidenceStyles(confidence)}>
                  {confidence}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {getMatchDiagnosticExplanation({
                  matchReason,
                  expandedQueryUsed,
                  fuseScore,
                })}
              </p>
            </section>
          )}
        </div>

        <footer className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print company summary
          </button>
          <p className="text-xs leading-relaxed text-slate-500">
            Synthetic demo record for FileSure. Not verified against the
            Ministry of Corporate Affairs (MCA) or any official government
            registry.
          </p>
        </footer>
      </div>
    </div>

    <CompanyPrintSummary company={company} />
  </>
  );
}
