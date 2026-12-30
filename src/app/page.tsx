import { Building2 } from "lucide-react";
import { CompanySearchWorkspace } from "@/components/search/CompanySearchWorkspace";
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
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Building2
              className="h-5 w-5 text-blue-600"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h1 className="text-base font-semibold text-slate-900">
                FileSure
              </h1>
              <span className="text-xs text-slate-500">
                Company search
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Synthetic demo dataset (not official MCA data)
          </p>
        </div>
      </header>

      <main className="flex-1">
        <CompanySearchWorkspace
          initialState={parsed.state}
          initialResponse={initialResponse}
        />
      </main>

      <footer className="no-print border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6">
          <span>
            FileSure — {initialResponse.meta.totalDatasetCount} synthetic
            company records validated and indexed server-side.
          </span>
          <span>
            Demo data only; not affiliated with or verified by MCA.
          </span>
        </div>
      </footer>
    </div>
  );
}
