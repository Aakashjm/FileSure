import { NextResponse, type NextRequest } from "next/server";
import { loadCompanies } from "@/lib/data/loadCompanies";
import { MAX_PINNED_COMPANIES } from "@/lib/storage/localStore";
import type { CompanyRecord } from "@/types/company";

export const dynamic = "force-dynamic";

export interface LookupCompaniesResponse {
  records: Record<string, CompanyRecord>;
  missing: string[];
}

/**
 * Resolves pinned company_number values strictly from the authoritative
 * server-loaded dataset so browser storage never serves untrusted details.
 */
export function GET(request: NextRequest) {
  try {
    const rawCins = request.nextUrl.searchParams.get("cins") ?? "";
    const requested = Array.from(
      new Set(
        rawCins
          .split(",")
          .map((item) => item.trim().toUpperCase())
          .filter((item) => item.length > 0),
      ),
    ).slice(0, MAX_PINNED_COMPANIES);

    if (requested.length === 0) {
      const empty: LookupCompaniesResponse = { records: {}, missing: [] };
      return NextResponse.json(empty, {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const { companies } = loadCompanies();
    const byCin = new Map<string, CompanyRecord>();
    for (const company of companies) {
      byCin.set(company.company_number.toUpperCase(), company);
    }

    const records: Record<string, CompanyRecord> = {};
    const missing: string[] = [];

    for (const cin of requested) {
      const match = byCin.get(cin);
      if (match) {
        records[cin] = match;
      } else {
        missing.push(cin);
      }
    }

    const payload: LookupCompaniesResponse = { records, missing };
    return NextResponse.json(payload, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to look up pinned company records." },
      { status: 500 },
    );
  }
}
