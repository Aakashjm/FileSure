import { NextResponse, type NextRequest } from "next/server";
import {
  buildExportFilename,
  serializeCompaniesToCsv,
} from "@/lib/export/csvExport";
import { queryCompaniesOnServer } from "@/lib/search/serverSearch";

export const dynamic = "force-dynamic";

/**
 * Exports the complete intended server-side result set matching the current
 * search, filter, and sort parameters as UTF-8 CSV with formula-injection
 * protection. Never exposes the raw source CSV file directly.
 */
export function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const q = searchParams.get("q") ?? "";
    const state = searchParams.get("state") ?? "";
    const status = searchParams.get("status") ?? "";
    const sort = searchParams.get("sort") ?? "";

    const result = queryCompaniesOnServer({ q, state, status, sort });

    if (result.kind === "validation_error") {
      return NextResponse.json(
        { error: result.message, code: result.code },
        { status: 400 },
      );
    }

    if (result.kind === "empty") {
      return NextResponse.json(
        { error: "No matching companies to export." },
        { status: 404 },
      );
    }

    const csv = serializeCompaniesToCsv(
      result.results.map((item) => item.company),
    );
    const filename = buildExportFilename({
      q,
      state: result.meta.appliedFilters.state,
      status: result.meta.appliedFilters.status,
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to export company records." },
      { status: 500 },
    );
  }
}
