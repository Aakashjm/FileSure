import { NextResponse, type NextRequest } from "next/server";
import { queryCompaniesOnServer } from "@/lib/search/serverSearch";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const response = queryCompaniesOnServer({
      q: searchParams.get("q"),
      state: searchParams.get("state"),
      status: searchParams.get("status"),
      sort: searchParams.get("sort"),
    });

    return NextResponse.json(response, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: "Unable to load or search the company dataset on the server.",
      },
      { status: 500 },
    );
  }
}
