"use client";

import { useCallback, useState } from "react";
import { AlertTriangle, Clock, Download, Pin } from "lucide-react";
import { CompanyCard } from "@/components/company/CompanyCard";
import { CompanyDetailsPanel } from "@/components/company/CompanyDetailsPanel";
import { ComparisonBar } from "@/components/company/ComparisonBar";
import { ComparisonModal } from "@/components/company/ComparisonModal";
import { PinnedCompaniesSection } from "@/components/company/PinnedCompaniesSection";
import { FilterBar } from "@/components/filters/FilterBar";
import { RecentSearchesBar } from "@/components/search/RecentSearchesBar";
import { SearchBar } from "@/components/search/SearchBar";
import { SearchFeedback } from "@/components/search/SearchFeedback";
import { useCompanyDetailsPanel } from "@/hooks/useCompanyDetailsPanel";
import { useComparison } from "@/hooks/useComparison";
import { usePinnedCompanies } from "@/hooks/usePinnedCompanies";
import { useRecentSearches } from "@/hooks/useRecentSearches";
import { useSearchUrlState } from "@/hooks/useSearchUrlState";
import { buildSearchQueryString } from "@/lib/ui/searchParams";
import type { CompanyRecord } from "@/types/company";
import type {
  DisplayCompanyResult,
  ServerQueryResponse,
  UrlSearchState,
} from "@/types/searchUi";

interface CompanySearchWorkspaceProps {
  initialState: UrlSearchState;
  initialResponse: ServerQueryResponse;
}

export function CompanySearchWorkspace({
  initialState,
  initialResponse,
}: CompanySearchWorkspaceProps) {
  const {
    draftQuery,
    urlState,
    response,
    isLoading,
    serverError,
    setDraftQuery,
    submitQuery,
    setStateFilter,
    setStatusFilter,
    setSortOption,
    clearFilters,
    resetAll,
    applyDidYouMean,
    retryLastRequest,
  } = useSearchUrlState({ initialState, initialResponse });

  const { selectedResult, lastSelectedCompanyNumber, openPanel, closePanel } =
    useCompanyDetailsPanel();
  const comparison = useComparison();
  const recent = useRecentSearches();
  const pinned = usePinnedCompanies();

  const [showPinnedSection, setShowPinnedSection] = useState(false);
  const [exportStatus, setExportStatus] = useState<{
    kind: "error" | "success";
    message: string;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleSubmitQuery = useCallback(
    (overrideQuery?: string) => {
      const targetQuery = overrideQuery !== undefined ? overrideQuery : draftQuery;
      if (targetQuery.trim().length > 0) {
        recent.recordSearch(targetQuery);
      }
      submitQuery(overrideQuery);
    },
    [draftQuery, recent, submitQuery],
  );

  const handleSelectRecent = useCallback(
    (query: string) => {
      recent.recordSearch(query);
      submitQuery(query);
    },
    [recent, submitQuery],
  );

  const handleApplyDidYouMean = useCallback(
    (suggestion: string) => {
      recent.recordSearch(suggestion);
      applyDidYouMean(suggestion);
    },
    [applyDidYouMean, recent],
  );

  const handleExportCsv = useCallback(async () => {
    if (response.kind !== "success" || response.totalMatches === 0 || serverError) {
      return;
    }

    setIsExporting(true);
    setExportStatus(null);

    try {
      const qs = buildSearchQueryString(urlState);
      const url = qs.length > 0 ? `/api/companies/export?${qs}` : "/api/companies/export";
      const res = await fetch(url, { method: "GET", cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Export failed (HTTP ${res.status}).`);
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const filenameMatch = /filename="([^"]+)"/.exec(disposition);
      const filename = filenameMatch?.[1] ?? "filesure-companies.csv";

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      setExportStatus({
        kind: "success",
        message: `Exported ${response.totalMatches} record(s) to ${filename}.`,
      });
    } catch (err) {
      setExportStatus({
        kind: "error",
        message:
          err instanceof Error
            ? err.message
            : "Unable to export company records.",
      });
    } finally {
      setIsExporting(false);
    }
  }, [response.kind, response.totalMatches, serverError, urlState]);

  const handleViewPinnedDetails = useCallback(
    (company: CompanyRecord, trigger: HTMLElement) => {
      const display: DisplayCompanyResult = {
        company,
        matchReason: null,
        confidence: null,
        fuseScore: null,
        matchedText: null,
        expandedQueryUsed: false,
      };
      openPanel(display, trigger);
    },
    [openPanel],
  );

  const totalDatasetCount = response.meta.totalDatasetCount;
  const sortWarning = response.meta.invalidUrlParams.find(
    (p) => p.param === "sort",
  );
  const canExport =
    !serverError && !isLoading && response.kind === "success" && response.totalMatches > 0;
  const pinnedVisible = showPinnedSection || pinned.resolvedItems.length > 0;

  return (
    <>
      <div className="no-print w-full">
        {/* Full-width neutral search & filter band */}
        <section
          aria-label="Company search controls"
          className="border-b border-slate-200 bg-slate-50"
        >
          <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
            <SearchBar
              value={draftQuery}
              isLoading={isLoading}
              onChange={setDraftQuery}
              onSubmit={handleSubmitQuery}
              onClear={() => submitQuery("")}
            />

            <RecentSearchesBar
              recentSearches={recent.recentSearches}
              onSelectQuery={handleSelectRecent}
              onClearHistory={recent.clearHistory}
            />

            <FilterBar
              selectedState={urlState.state}
              selectedStatus={urlState.status}
              selectedSort={urlState.sort}
              isBrowseMode={response.meta.isBrowseMode}
              sortOverridesRelevance={response.meta.sortOverridesRelevance}
              onStateChange={setStateFilter}
              onStatusChange={setStatusFilter}
              onSortChange={setSortOption}
              onClearFilters={clearFilters}
            />
          </div>
        </section>

        {/* Main white content canvas */}
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          {/* Pinned companies section */}
          {pinnedVisible && (
            <div className="mb-5">
              <PinnedCompaniesSection
                items={pinned.resolvedItems}
                isLoading={pinned.isLoading}
                error={pinned.error}
                onViewDetails={handleViewPinnedDetails}
                onUnpin={pinned.unpin}
                onClearAll={pinned.clearAll}
              />
            </div>
          )}

          {sortWarning && (
            <div
              role="status"
              className="mb-4 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900"
            >
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <span>{sortWarning.reason}</span>
            </div>
          )}

          {/* Results toolbar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div aria-live="polite" aria-atomic="true">
              <p className="text-sm text-slate-600">
                Showing{" "}
                <span className="font-semibold text-slate-900 tabular-nums">
                  {serverError ? 0 : response.totalMatches}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-900 tabular-nums">
                  {totalDatasetCount}
                </span>{" "}
                companies
                {response.meta.isBrowseMode &&
                  response.totalMatches === totalDatasetCount &&
                  " (browsing all records)"}
                {!response.meta.isBrowseMode &&
                  response.originalQuery.trim().length > 0 && (
                    <>
                      {" "}
                      for{" "}
                      <span className="font-medium text-slate-900">
                        &ldquo;{response.originalQuery.trim()}&rdquo;
                      </span>
                    </>
                  )}
              </p>
              {isLoading && (
                <span className="text-xs font-medium text-blue-600">
                  Updating results
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {recent.recentSearches.length > 0 && (
                <a
                  href="#recent-searches-bar"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Recent ({recent.recentSearches.length})
                </a>
              )}

              {!pinnedVisible && (
                <button
                  type="button"
                  onClick={() => setShowPinnedSection(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  Pinned ({pinned.resolvedItems.length})
                </button>
              )}

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={!canExport || isExporting}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  canExport && !isExporting
                    ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    : "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                }`}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {isExporting
                  ? "Exporting"
                  : `Export CSV${response.kind === "success" ? ` (${response.totalMatches})` : ""}`}
              </button>
            </div>
          </div>

          {exportStatus && (
            <div
              role={exportStatus.kind === "error" ? "alert" : "status"}
              className={`mb-3 rounded-md border px-3.5 py-2 text-xs ${
                exportStatus.kind === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-900"
              }`}
            >
              {exportStatus.message}
            </div>
          )}

          {/* Feedback states (error / validation / empty) */}
          <SearchFeedback
            response={response}
            serverError={serverError}
            onRetry={retryLastRequest}
            onClearFilters={clearFilters}
            onResetAll={resetAll}
            onApplyDidYouMean={handleApplyDidYouMean}
          />

          {/* Enterprise hairline ledger results */}
          {!serverError && response.kind === "success" && (
            <section
              aria-label="Company search results"
              className={`overflow-hidden rounded-lg border border-slate-200 bg-white ${
                isLoading ? "opacity-70" : "opacity-100"
              }`}
            >
              <div
                aria-hidden="true"
                className="hidden border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 lg:grid lg:grid-cols-[minmax(0,1fr)_172px] lg:gap-3"
              >
                <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_178px_98px_96px_132px] lg:gap-3 lg:px-1">
                  <span>Company</span>
                  <span>CIN</span>
                  <span>State</span>
                  <span>Incorporated</span>
                  <span>Status</span>
                </div>
                <span className="text-right">Actions</span>
              </div>

              <div className="divide-y divide-slate-200">
                {response.results.map((item) => (
                  <CompanyCard
                    key={item.company.company_number}
                    result={item}
                    searchQuery={response.originalQuery}
                    isSelected={
                      lastSelectedCompanyNumber === item.company.company_number
                    }
                    isCompared={comparison.isSelected(item.company.company_number)}
                    compareDisabled={comparison.isFull}
                    isPinned={pinned.isPinned(item.company.company_number)}
                    onSelect={openPanel}
                    onToggleCompare={comparison.toggleCompany}
                    onTogglePin={pinned.togglePin}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Sticky comparison selection bar */}
          <ComparisonBar
            selectedCompanies={comparison.selectedCompanies}
            limitMessage={comparison.limitMessage}
            onRemove={comparison.removeCompany}
            onClearAll={comparison.clearAll}
            onOpenComparison={comparison.openModal}
          />

          {/* Side-by-side comparison modal */}
          <ComparisonModal
            isOpen={comparison.isOpen}
            companies={comparison.selectedCompanies}
            onRemove={comparison.removeCompany}
            onClearAll={comparison.clearAll}
            onClose={comparison.closeModal}
          />
        </div>
      </div>

      {/* Rendered outside .no-print so @media print displays CompanyPrintSummary cleanly */}
      <CompanyDetailsPanel result={selectedResult} onClose={closePanel} />
    </>
  );
}
