"use client";

import { useEffect, useId, useRef } from "react";
import { GitCompareArrows, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import {
  formatIncorporationDate,
  formatInrCurrency,
  getStatusStyles,
} from "@/lib/ui/formatters";
import type { CompanyRecord } from "@/types/company";

interface ComparisonModalProps {
  isOpen: boolean;
  companies: readonly CompanyRecord[];
  onRemove: (companyNumber: string) => void;
  onClearAll: () => void;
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

export function ComparisonModal({
  isOpen,
  companies,
  onRemove,
  onClearAll,
  onClose,
}: ComparisonModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen || companies.length === 0) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const rafId = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !dialogRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !dialogRef.current.contains(active)) {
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
  }, [isOpen, companies.length, onClose]);

  if (!isOpen || companies.length === 0) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-900 text-white">
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id={titleId} className="text-base font-semibold text-slate-900">
                Compare Companies ({companies.length})
              </h2>
              <p className="text-xs text-slate-600">
                Entities are distinguished by their unique CIN, never by name.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close comparison dialog"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th
                    scope="col"
                    className="w-44 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Attribute
                  </th>
                  {companies.map((company) => (
                    <th
                      key={company.company_number}
                      scope="col"
                      className="min-w-[200px] border-l border-slate-200 px-4 py-3 align-top"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-slate-900 break-words">
                          {company.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemove(company.company_number)}
                          aria-label={`Remove ${company.name} (${company.company_number})`}
                          className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                <tr>
                  <th scope="row" className="bg-slate-50/50 px-4 py-3 text-xs font-medium text-slate-600">
                    Company name
                  </th>
                  {companies.map((company) => (
                    <td
                      key={company.company_number}
                      className="border-l border-slate-200 px-4 py-3 font-medium text-slate-900 break-words"
                    >
                      {company.name}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th scope="row" className="bg-slate-50/50 px-4 py-3 text-xs font-medium text-slate-600">
                    Former name
                  </th>
                  {companies.map((company) => (
                    <td
                      key={company.company_number}
                      className="border-l border-slate-200 px-4 py-3 text-slate-800 break-words"
                    >
                      {company.old_name !== null ? (
                        company.old_name
                      ) : (
                        <span className="text-xs italic text-slate-500">
                          None recorded
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th scope="row" className="bg-slate-50/50 px-4 py-3 text-xs font-medium text-slate-600">
                    CIN
                  </th>
                  {companies.map((company) => (
                    <td
                      key={company.company_number}
                      className="border-l border-slate-200 px-4 py-3 font-mono text-xs font-medium text-slate-900 tabular-nums break-all"
                    >
                      {company.company_number}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th scope="row" className="bg-slate-50/50 px-4 py-3 text-xs font-medium text-slate-600">
                    State
                  </th>
                  {companies.map((company) => (
                    <td
                      key={company.company_number}
                      className="border-l border-slate-200 px-4 py-3 text-slate-900"
                    >
                      {company.state}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th scope="row" className="bg-slate-50/50 px-4 py-3 text-xs font-medium text-slate-600">
                    Status
                  </th>
                  {companies.map((company) => (
                    <td
                      key={company.company_number}
                      className="border-l border-slate-200 px-4 py-3"
                    >
                      <Badge className={getStatusStyles(company.status)}>
                        {company.status}
                      </Badge>
                    </td>
                  ))}
                </tr>

                <tr>
                  <th scope="row" className="bg-slate-50/50 px-4 py-3 text-xs font-medium text-slate-600">
                    Incorporation date
                  </th>
                  {companies.map((company) => (
                    <td
                      key={company.company_number}
                      className="border-l border-slate-200 px-4 py-3 text-slate-900 tabular-nums"
                    >
                      {formatIncorporationDate(company.incorporated)}{" "}
                      <span className="block text-xs text-slate-500">
                        {company.incorporated}
                      </span>
                    </td>
                  ))}
                </tr>

                <tr>
                  <th scope="row" className="bg-slate-50/50 px-4 py-3 text-xs font-medium text-slate-600">
                    Paid-up capital
                  </th>
                  {companies.map((company) => (
                    <td
                      key={company.company_number}
                      className="border-l border-slate-200 px-4 py-3 font-semibold text-slate-900 tabular-nums"
                    >
                      {formatInrCurrency(company.paid_up_capital_inr)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <footer className="border-t border-slate-200 bg-slate-50 px-6 py-3">
          <p className="text-xs text-slate-500">
            Synthetic demo records for FileSure. Not verified against MCA or any
            official government registry.
          </p>
        </footer>
      </div>
    </div>
  );
}
