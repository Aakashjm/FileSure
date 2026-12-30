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
  const rowRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isTooltipOpen || !tooltipRef.current) return;

    let rafId: number | null = null;
    const scheduleScroll = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        tooltipRef.current?.scrollIntoView({ block: "nearest" });
      });
    };

    const isKeyboardFocus = Boolean(
      rowRef.current?.querySelector("button:focus-visible"),
    );
    const isPointerInteracting = Boolean(
      rowRef.current?.querySelector("button:hover, button:active"),
    );

    // Only scroll immediately for keyboard focus. While a pointer is hovering
    // or pressing the trigger, defer scrolling until after the click completes
    // so the button never shifts out from under the cursor and drops the click.
    if (isPointerInteracting && !isKeyboardFocus) {
      const cleanup = () => {
        window.removeEventListener("click", handleAfterClick);
        window.removeEventListener("pointercancel", handleCancel);
        if (rafId !== null) cancelAnimationFrame(rafId);
      };
      const handleAfterClick = () => {
        window.removeEventListener("pointercancel", handleCancel);
        scheduleScroll();
      };
      const handleCancel = () => {
        window.removeEventListener("click", handleAfterClick);
        if (rafId !== null) cancelAnimationFrame(rafId);
      };

      window.addEventListener("click", handleAfterClick, { once: true });
      window.addEventListener("pointercancel", handleCancel, { once: true });
      return cleanup;
    }

    scheduleScroll();
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isTooltipOpen]);

  return (
    <div ref={rowRef} className="px-4 py-3">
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
          ref={tooltipRef}
          id={tooltipId}
          role="tooltip"
          className="mt-2 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs leading-relaxed font-normal text-slate-100"
        >
          {PAID_UP_CAPITAL_TOOLTIP_TEXT}
        </div>
      )}
    </div>
  );
}

/**
 * Accessible centered modal dialog displaying full company record details.
 * - Moves focus into the modal on open
 * - Traps Tab / Shift+Tab focus while open
 * - Closes on Escape or backdrop click (deferring to open nested tooltips)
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

    const rafId = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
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
      <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/45"
        />

        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          className="relative z-10 flex h-[min(680px,85vh)] max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="flex items-start justify-between gap-4 border-b border-white/10 bg-[#0C1017] px-5 py-4 text-white sm:px-6">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={getStatusStyles(company.status)}>
                  {company.status}
                </Badge>
                {matchReason && confidence && (
                  <Badge className={getConfidenceStyles(confidence)}>
                    {getMatchReasonLabel(matchReason)}
                  </Badge>
                )}
              </div>
              <h2
                id={titleId}
                className="mt-2.5 text-lg font-semibold leading-snug text-white"
              >
                {company.name}
              </h2>
              <p
                id={descriptionId}
                className="mt-0.5 font-mono text-xs text-slate-300 tabular-nums"
              >
                CIN: {company.company_number}
              </p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close company details"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-500 hover:bg-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
            <section aria-label="Company master details">
              <dl className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/40">
                <div className="flex items-start gap-3 px-4 py-3">
                  <Building2
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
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
                  <div className="flex items-start gap-3 px-4 py-3">
                    <History
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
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

                <div className="flex items-start gap-3 px-4 py-3">
                  <Hash
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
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

                <div className="flex items-start gap-3 px-4 py-3">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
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

                <div className="flex items-start gap-3 px-4 py-3">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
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

                <div className="flex items-start gap-3 px-4 py-3">
                  <Calendar
                    className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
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
                className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Info
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>Match diagnostics</span>
                  <Badge className={getConfidenceStyles(confidence)}>
                    {confidence}
                  </Badge>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {getMatchDiagnosticExplanation({
                    matchReason,
                    expandedQueryUsed,
                    fuseScore,
                  })}
                </p>
              </section>
            )}
          </div>

          <footer className="flex flex-col gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
