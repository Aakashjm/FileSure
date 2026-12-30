export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading companies"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="h-4 w-56 rounded bg-slate-200 motion-safe:animate-pulse" />
        <div className="mt-3 h-11 w-full rounded-lg bg-slate-100 motion-safe:animate-pulse" />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="h-9 rounded-lg bg-slate-100 motion-safe:animate-pulse" />
          <div className="h-9 rounded-lg bg-slate-100 motion-safe:animate-pulse" />
          <div className="h-9 rounded-lg bg-slate-100 motion-safe:animate-pulse" />
        </div>
      </div>

      <div className="mt-6 space-y-2.5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-20 rounded-xl border border-slate-200 bg-white p-4 motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
