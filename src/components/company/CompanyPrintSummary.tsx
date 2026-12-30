import {
  formatIncorporationDate,
  formatInrCurrency,
} from "@/lib/ui/formatters";
import type { CompanyRecord } from "@/types/company";

interface CompanyPrintSummaryProps {
  company: CompanyRecord;
}

/**
 * Dedicated A4 print-only summary rendered via @media print rules.
 * Hidden on screen so it never clutters interactive views.
 */
export function CompanyPrintSummary({ company }: CompanyPrintSummaryProps) {
  return (
    <article
      data-testid="print-summary"
      className="print-only hidden bg-white text-slate-900"
    >
      <header className="border-b-2 border-slate-900 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-600">
              FileSure — Company Summary
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-tight text-slate-900 break-words">
              {company.name}
            </h1>
            <p className="mt-1 font-mono text-sm text-slate-700 break-all">
              CIN: {company.company_number}
            </p>
          </div>
          <span className="shrink-0 rounded border border-slate-400 px-2.5 py-1 text-xs font-semibold text-slate-900">
            {company.status}
          </span>
        </div>
      </header>

      <div className="mt-4 rounded border border-amber-400 bg-amber-50 px-3 py-2 text-xs text-slate-900">
        <strong>Synthetic Demo Data Disclaimer:</strong> This summary contains
        synthetic demo data generated for FileSure. It is not verified against
        the Ministry of Corporate Affairs (MCA) or any official government
        registry.
      </div>

      <section className="mt-6">
        <h2 className="border-b border-slate-300 pb-1.5 text-sm font-semibold uppercase tracking-wide text-slate-700">
          Master Details
        </h2>
        <dl className="mt-3 divide-y divide-slate-200 border border-slate-300">
          <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm">
            <dt className="font-medium text-slate-600">Current company name</dt>
            <dd className="font-semibold text-slate-900 break-words">
              {company.name}
            </dd>
          </div>

          {company.old_name !== null && (
            <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm">
              <dt className="font-medium text-slate-600">Former name</dt>
              <dd className="font-medium text-slate-900 break-words">
                {company.old_name}
              </dd>
            </div>
          )}

          <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm">
            <dt className="font-medium text-slate-600">
              Company Identification Number (CIN)
            </dt>
            <dd className="font-mono font-medium text-slate-900 break-all">
              {company.company_number}
            </dd>
          </div>

          <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm">
            <dt className="font-medium text-slate-600">Registered state</dt>
            <dd className="text-slate-900">{company.state}</dd>
          </div>

          <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm">
            <dt className="font-medium text-slate-600">Company status</dt>
            <dd className="text-slate-900">{company.status}</dd>
          </div>

          <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm">
            <dt className="font-medium text-slate-600">Incorporation date</dt>
            <dd className="text-slate-900">
              {formatIncorporationDate(company.incorporated)} (
              {company.incorporated})
            </dd>
          </div>

          <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm">
            <dt className="font-medium text-slate-600">Paid-up capital</dt>
            <dd className="font-semibold text-slate-900">
              {formatInrCurrency(company.paid_up_capital_inr)}
              <span className="mt-0.5 block text-xs font-normal text-slate-600">
                Total amount of money shareholders have actually paid to the
                company for issued shares.
              </span>
            </dd>
          </div>
        </dl>
      </section>

      <footer className="mt-8 border-t border-slate-300 pt-3 text-xs text-slate-600">
        <p>
          Printed from FileSure (synthetic demo dataset). Not an official MCA
          filing, certificate, or registry extract.
        </p>
      </footer>
    </article>
  );
}
