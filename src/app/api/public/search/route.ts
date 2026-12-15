import { NextRequest, NextResponse } from "next/server";
import { getPublishedNews } from "@/lib/public-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const term = (request.nextUrl.searchParams.get("q") ?? "").trim().toLocaleLowerCase("hi-IN");
  if (term.length < 2) return NextResponse.json({ items: [] });

  try {
    const news = await getPublishedNews();
    const items = news
      .filter((story) => [
        story.title, story.summary, story.category, story.location,
        story.reporterName, ...story.tags,
      ].join(" ").toLocaleLowerCase("hi-IN").includes(term))
      .slice(0, 15)
      .map(({ id, title, slug, category }) => ({ id, title, slug, category }));

    return NextResponse.json({ items }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Public news search failed:", error);
    return NextResponse.json({ error: "खबरें खोजी नहीं जा सकीं।" }, { status: 500 });
  }
}
