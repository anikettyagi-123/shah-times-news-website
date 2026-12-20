import { NextRequest, NextResponse } from "next/server";
import { searchPublicNews } from "@/lib/public-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const term = (request.nextUrl.searchParams.get("q") ?? "")
    .trim()
    .slice(0, 100)
    .toLocaleLowerCase("hi-IN");
  if (term.length < 2) {
    return NextResponse.json({ items: [] }, {
      headers: { "Cache-Control": "public, max-age=5, s-maxage=15, stale-while-revalidate=60" },
    });
  }

  try {
    const news = await searchPublicNews(term);
    const items = news
      .slice(0, 15)
      .map(({ id, title, slug, category }) => ({ id, title, slug, category }));

    return NextResponse.json({ items }, {
      headers: {
        "Cache-Control": "public, max-age=15, s-maxage=60, stale-while-revalidate=300",
        "Vary": "Accept-Encoding",
      },
    });
  } catch (error) {
    console.error("Public news search failed:", error);
    return NextResponse.json({ error: "खबरें खोजी नहीं जा सकीं।" }, { status: 500 });
  }
}
