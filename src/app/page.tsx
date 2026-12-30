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
    <div className="flex min-h-screen flex-col">
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-900 text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight tracking-tight text-slate-900">
                FileSure
              </h1>
              <p className="text-xs text-slate-600">
                Company Master Search
              </p>
            </div>
          </div>

          <p className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
            Synthetic demo dataset · Not official MCA data
          </p>
        </div>
      </header>

      <main className="flex-1">
        <CompanySearchWorkspace
          initialState={parsed.state}
          initialResponse={initialResponse}
        />
      </main>

      <footer className="no-print mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6">
          <span>
            FileSure — {initialResponse.meta.totalDatasetCount} synthetic
            company records validated and indexed server-side.
          </span>
          <span>
            Disclaimer: Demo data only; not affiliated with or verified by MCA.
          </span>
        </div>
      </footer>
    </div>
  );
}
