import { CompanySearchWorkspace } from "@/components/search/CompanySearchWorkspace";
import { FileSureLogo } from "@/components/ui/BrandAssets";
import { queryCompaniesOnServer } from "@/lib/search/serverSearch";
import { parseUrlSearchState } from "@/lib/ui/searchParams";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolvedParams = await searchParams;
  const parsed = parseUrlSearchState(resolvedParams);

  const initialResponse = queryCompaniesOnServer({
    q: parsed.state.q,
    state: parsed.state.state,
    status: parsed.state.status,
    sort: parsed.rawSort || parsed.state.sort,
  });

  return (
    <div className="min-h-screen px-2.5 py-3 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="filesure-shell mx-auto flex max-w-[1360px] flex-col overflow-hidden rounded-[20px] bg-[#F4F6FA] text-slate-900 sm:rounded-[26px]">
        <main className="flex-1">
          <CompanySearchWorkspace
            initialState={parsed.state}
            initialResponse={initialResponse}
          />
        </main>

        <footer className="no-print border-t border-slate-200/90 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-slate-500 sm:px-8">
            <div className="flex flex-wrap items-center gap-3">
              <FileSureLogo variant="light" className="h-5 w-auto" />
              <span>
                {initialResponse.meta.totalDatasetCount} synthetic company
                records validated and indexed server-side.
              </span>
            </div>
            <span>
              Demo data only; not affiliated with or verified by MCA.
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
