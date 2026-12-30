"use client";

import { AlertCircle } from "lucide-react";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl items-center px-6 py-12">
      <div
        role="alert"
        className="w-full rounded-lg border border-rose-200 bg-white p-6"
      >
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <div>
            <h1 className="text-base font-semibold text-slate-900">
              Unable to load company dataset
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {error.message ||
                "A server error occurred while loading or validating the company records."}
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-4 h-9 rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
