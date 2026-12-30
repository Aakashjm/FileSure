"use client";

import { useCallback, useState } from "react";
import { AlertTriangle, Download } from "lucide-react";
import { CompanyCard } from "@/components/company/CompanyCard";
import { CompanyDetailsPanel } from "@/components/company/CompanyDetailsPanel";
import { ComparisonBar } from "@/components/company/ComparisonBar";
import { ComparisonModal } from "@/components/company/ComparisonModal";
import { PinnedCompaniesSection } from "@/components/company/PinnedCompaniesSection";
import { FilterBar, SortOrderControl } from "@/components/filters/FilterBar";
import { RecentSearchesBar } from "@/components/search/RecentSearchesBar";
import { SearchBar } from "@/components/search/SearchBar";
import { SearchFeedback } from "@/components/search/SearchFeedback";
import {
  FileSureLogo,
  HeroEntityGraphic,
} from "@/components/ui/BrandAssets";
import { useCompanyDetailsPanel } from "@/hooks/useCompanyDetailsPanel";
import { useComparison } from "@/hooks/useComparison";
import { usePinnedCompanies } from "@/hooks/usePinnedCompanies";
import { useRecentSearches } from "@/hooks/useRecentSearches";
import { useSearchUrlState } from "@/hooks/useSearchUrlState";
import { SORT_OPTION_LABELS } from "@/lib/ui/formatters";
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
    if (
      response.kind !== "success" ||
      response.totalMatches === 0 ||
      serverError
    ) {
      return;
    }

    setIsExporting(true);
    setExportStatus(null);

    try {
      const qs = buildSearchQueryString(urlState);
      const url =
        qs.length > 0 ? `/api/companies/export?${qs}` : "/api/companies/export";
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
    !serverError &&
    !isLoading &&
    response.kind === "success" &&
    response.totalMatches > 0;
  const pinnedVisible = showPinnedSection || pinned.resolvedItems.length > 0;

  return (
    <>
      <div className="no-print w-full">
        {/* Dark near-black top navigation & hero band */}
        <section
          aria-label="Company search controls"
          className="bg-[#0C1017] text-white"
        >
          {/* Top navigation bar echoing the reference shell */}
          <header className="border-b border-white/8 px-5 sm:px-8">
            <div className="flex min-h-[64px] flex-wrap items-center justify-between gap-4">
              <div className="flex items-center">
                <FileSureLogo
                  variant="dark"
                  className="h-6 w-auto sm:h-[26px]"
                />
              </div>

              <nav
                aria-label="Primary workspace navigation"
                className="flex flex-wrap items-center gap-5 sm:gap-7"
              >
                <a
                  href="#company-directory"
                  aria-current="page"
                  className="relative py-4 text-sm font-medium text-blue-400 transition-colors hover:text-blue-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[3px] rounded-b-full bg-blue-500"
                  />
                  Company Search
                </a>

                <button
                  type="button"
                  onClick={() => setShowPinnedSection((prev) => !prev)}
                  className="cursor-pointer py-4 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
                >
                  Pinned ({pinned.resolvedItems.length})
                </button>

                {recent.recentSearches.length > 0 && (
                  <a
                    href="#recent-searches-bar"
                    className="py-4 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
                  >
                    Recent ({recent.recentSearches.length})
                  </a>
                )}

                {comparison.selectedCompanies.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => comparison.openModal(e.currentTarget)}
                    className="cursor-pointer py-4 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
                  >
                    Compare ({comparison.selectedCompanies.length})
                  </button>
                )}
              </nav>

              <p className="hidden rounded-full border border-white/12 bg-white/6 px-3 py-1 text-xs text-slate-300 md:inline-flex">
                Synthetic demo dataset (not official MCA data)
              </p>
            </div>
          </header>

          {/* Hero headline + abstract corporate graphic + pill search bar */}
          <div className="px-5 pt-7 pb-8 sm:px-8 sm:pt-8 sm:pb-9">
            <div className="flex items-center justify-between gap-6">
              <div className="max-w-2xl">
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
                  Discover and Explore Companies
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400 sm:text-[15px]">
                  Search {totalDatasetCount} synthetic Indian company records by
                  current name, former name, or 21-character CIN.
                </p>
                <p className="mt-2 inline-flex rounded-full border border-white/12 bg-white/6 px-2.5 py-0.5 text-[11px] text-slate-300 md:hidden">
                  Synthetic demo dataset (not official MCA data)
                </p>
              </div>

              <HeroEntityGraphic />
            </div>

            <div className="mt-6">
              <SearchBar
                value={draftQuery}
                selectedState={urlState.state}
                isLoading={isLoading}
                onChange={setDraftQuery}
                onStateChange={setStateFilter}
                onSubmit={handleSubmitQuery}
                onClear={() => submitQuery("")}
              />

              <RecentSearchesBar
                recentSearches={recent.recentSearches}
                onSelectQuery={handleSelectRecent}
                onClearHistory={recent.clearHistory}
              />
            </div>
          </div>
        </section>

        {/* Light cool-grey discovery workspace */}
        <div
          id="company-directory"
          className="px-5 py-6 sm:px-8 sm:py-7"
        >
          {/* Section header matching reference */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div aria-live="polite" aria-atomic="true">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                Company Directory
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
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
                {isLoading && (
                  <span className="ml-2 text-xs font-medium text-blue-600">
                    Updating results
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SortOrderControl
                selectedSort={urlState.sort}
                onSortChange={setSortOption}
              />

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={!canExport || isExporting}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium shadow-2xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  canExport && !isExporting
                    ? "cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900"
                    : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                }`}
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                {isExporting
                  ? "Exporting"
                  : `Export CSV${response.kind === "success" ? ` (${response.totalMatches})` : ""}`}
              </button>
            </div>
          </div>

          {!response.meta.isBrowseMode && response.meta.sortOverridesRelevance && (
            <p className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
              Showing results sorted by{" "}
              <span className="font-semibold text-slate-900">
                {SORT_OPTION_LABELS[urlState.sort]}
              </span>
              . Switch back to{" "}
              <button
                type="button"
                onClick={() => setSortOption("relevance")}
                className="cursor-pointer font-medium text-blue-600 underline underline-offset-2 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Relevance (default)
              </button>{" "}
              to prioritize exact CIN, current-name, and former-name matches.
            </p>
          )}

          {/* Left Filter Sidebar + Right 3-column Card Grid */}
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-7">
            <div className="w-full lg:sticky lg:top-6 lg:w-[228px] lg:shrink-0 xl:w-[244px]">
              <FilterBar
                selectedState={urlState.state}
                selectedStatus={urlState.status}
                onStateChange={setStateFilter}
                onStatusChange={setStatusFilter}
                onClearFilters={clearFilters}
              />
            </div>

            <div className="min-w-0 flex-1">
              {pinnedVisible && (
                <div className="mb-4">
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
                  className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
                >
                  <AlertTriangle
                    className="h-4 w-4 shrink-0 text-amber-600"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{sortWarning.reason}</span>
                </div>
              )}

              {exportStatus && (
                <div
                  role={exportStatus.kind === "error" ? "alert" : "status"}
                  className={`mb-4 rounded-xl border px-4 py-2.5 text-xs ${
                    exportStatus.kind === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-800"
                      : "border-emerald-200 bg-emerald-50 text-emerald-900"
                  }`}
                >
                  {exportStatus.message}
                </div>
              )}

              <SearchFeedback
                response={response}
                serverError={serverError}
                onRetry={retryLastRequest}
                onClearFilters={clearFilters}
                onResetAll={resetAll}
                onApplyDidYouMean={handleApplyDidYouMean}
              />

              {!serverError && response.kind === "success" && (
                <section
                  aria-label="Company search results"
                  className={`transition-opacity ${
                    isLoading ? "opacity-70" : "opacity-100"
                  }`}
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {response.results.map((item) => (
                      <CompanyCard
                        key={item.company.company_number}
                        result={item}
                        searchQuery={response.originalQuery}
                        isSelected={
                          lastSelectedCompanyNumber ===
                          item.company.company_number
                        }
                        isCompared={comparison.isSelected(
                          item.company.company_number,
                        )}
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

              <ComparisonBar
                selectedCompanies={comparison.selectedCompanies}
                limitMessage={comparison.limitMessage}
                onRemove={comparison.removeCompany}
                onClearAll={comparison.clearAll}
                onOpenComparison={comparison.openModal}
              />
            </div>
          </div>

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
