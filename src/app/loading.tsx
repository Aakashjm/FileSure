export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading companies"
      className="min-h-screen px-2.5 py-3 sm:px-6 sm:py-6 lg:px-8 lg:py-8"
    >
      <div className="filesure-shell mx-auto max-w-[1360px] overflow-hidden rounded-[20px] bg-[#F4F6FA] sm:rounded-[26px]">
        <div className="bg-[#0C1017] px-5 py-6 sm:px-8">
          <div className="h-7 w-36 rounded-lg bg-slate-800" />
          <div className="mt-7 h-9 w-80 max-w-full rounded-lg bg-slate-800" />
          <div className="mt-6 h-14 w-full rounded-full bg-white/90" />
        </div>

        <div className="flex flex-col gap-6 px-5 py-6 sm:px-8 lg:flex-row">
          <div className="hidden w-[240px] shrink-0 space-y-4 lg:block">
            <div className="h-5 w-24 rounded bg-slate-200" />
            <div className="h-9 rounded-lg bg-slate-200/80" />
            <div className="h-9 rounded-lg bg-slate-200/80" />
          </div>

          <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-44 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="h-9 w-9 rounded-xl bg-slate-100" />
                <div className="mt-3 h-4 w-3/4 rounded bg-slate-200" />
                <div className="mt-2 h-3 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
