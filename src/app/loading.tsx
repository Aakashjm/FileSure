export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading companies"
      className="w-full"
    >
      <div className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="h-4 w-56 rounded bg-slate-200" />
          <div className="mt-2 h-11 w-full rounded-md bg-slate-200/80" />
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="h-9 rounded-md bg-slate-200/70" />
            <div className="h-9 rounded-md bg-slate-200/70" />
            <div className="h-9 rounded-md bg-slate-200/70" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl divide-y divide-slate-200 px-4 py-6 sm:px-6">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between py-4">
            <div className="h-4 w-64 rounded bg-slate-100" />
            <div className="h-4 w-28 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
