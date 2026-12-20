import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE_TAGS = {
  all: [
    "public-site",
    "public-news",
    "public-news-index",
    "public-taxonomy",
    "public-media",
    "public-special-coverage",
    "public-epapers",
  ],
  news: [
    "public-site",
    "public-news",
    "public-news-index",
    "public-taxonomy",
    "public-special-coverage",
  ],
  taxonomy: ["public-site", "public-taxonomy"],
  media: ["public-site", "public-media"],
  specialCoverage: ["public-site", "public-special-coverage"],
  epaper: ["public-site", "public-epapers"],
} as const;

const PATHS_BY_KIND = {
  all: [
    "/", "/latest", "/main-news", "/videos", "/shorts", "/search",
    "/special-coverage", "/epaper", "/sitemap.xml",
    "/category/[slug]", "/tag/[slug]", "/news/[slug]",
    "/special-coverage/[id]",
  ],
  news: [
    "/", "/latest", "/main-news", "/search", "/sitemap.xml",
    "/category/[slug]", "/tag/[slug]", "/news/[slug]",
    "/special-coverage", "/special-coverage/[id]",
  ],
  taxonomy: ["/", "/category/[slug]", "/tag/[slug]"],
  media: ["/", "/videos", "/shorts"],
  specialCoverage: ["/", "/special-coverage", "/special-coverage/[id]"],
  epaper: ["/", "/epaper"],
} as const;

type RevalidationKind = keyof typeof CACHE_TAGS;


function validSecret(request: NextRequest): boolean {
  const expected = process.env.PUBLIC_CONTENT_REVALIDATE_SECRET?.trim();
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (!expected || !supplied) return false;

  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);
  return expectedBuffer.length === suppliedBuffer.length
    && timingSafeEqual(expectedBuffer, suppliedBuffer);
}

/**
 * Called by the CMS after a publish, edit, unpublish, delete, category/tag
 * change, media update or e-paper update. The CMS must send:
 * Authorization: Bearer <PUBLIC_CONTENT_REVALIDATE_SECRET>
 */
export async function POST(request: NextRequest) {
  const configuredSecret = process.env.PUBLIC_CONTENT_REVALIDATE_SECRET?.trim();
  if (!configuredSecret) {
    return NextResponse.json(
      { error: "Public content revalidation is not configured." },
      { status: 503 },
    );
  }

  if (!validSecret(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({})) as { kind?: unknown };
    const requestedKind = typeof body.kind === "string" ? body.kind : "all";
    const kind: RevalidationKind = Object.prototype.hasOwnProperty.call(CACHE_TAGS, requestedKind)
      ? requestedKind as RevalidationKind
      : "all";

    // Publishing should not serve the old version on the first request after
    // invalidation. Expire entries immediately; the next request regenerates them.
    for (const tag of CACHE_TAGS[kind]) {
      revalidateTag(tag, { expire: 0 });
    }

    for (const path of PATHS_BY_KIND[kind]) {
      if (path.includes("[") && path.includes("]")) {
        revalidatePath(path, "page");
      } else {
        revalidatePath(path);
      }
    }

    return NextResponse.json({ revalidated: true, kind, tags: CACHE_TAGS[kind] });
  } catch (error) {
    console.error("Public content cache invalidation failed:", error);
    return NextResponse.json({ error: "Cache invalidation failed." }, { status: 500 });
  }
}
