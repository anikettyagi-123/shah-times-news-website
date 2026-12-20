import { unstable_cache } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function fetchPublishedEditionStatus(epaperId: string): Promise<boolean> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!projectId || !apiKey) return false;

  const endpoint =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents/epapers/${encodeURIComponent(epaperId)}` +
    `?key=${encodeURIComponent(apiKey)}&mask.fieldPaths=status`;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const response = await fetch(endpoint, {
    cache: "no-store",
    headers: siteUrl ? { Referer: siteUrl } : undefined,
  });
  if (!response.ok) return false;

  const document = await response.json() as {
    fields?: { status?: { stringValue?: string } };
  };
  return document.fields?.status?.stringValue === "published";
}

const getCachedPublishedEditionStatus = unstable_cache(
  fetchPublishedEditionStatus,
  ["shah-times-epaper-published-status-v1"],
  { revalidate: 60, tags: ["public-epapers"] },
);

async function isPublishedEdition(epaperId: string): Promise<boolean> {
  try {
    return await getCachedPublishedEditionStatus(epaperId);
  } catch (error) {
    console.error("E-paper publication status check failed:", error);
    return false;
  }
}

/**
 * Same-origin, range-aware PDF stream for the public reader. The URL is
 * accepted only for this Firebase Storage bucket and an epapers/{id}/ object
 * whose Firestore edition is currently published.
 */
export async function GET(request: NextRequest) {
  try {
    const rawUrl = request.nextUrl.searchParams.get("url")?.trim() ?? "";
    if (!rawUrl || rawUrl.length > 12_000) {
      return jsonError("Invalid e-paper PDF URL.", 400);
    }

    const expectedBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim();
    if (!expectedBucket) {
      return jsonError("Firebase Storage bucket is not configured.", 503);
    }

    let source: URL;
    try {
      source = new URL(rawUrl);
    } catch {
      return jsonError("Invalid e-paper PDF URL.", 400);
    }

    if (source.protocol !== "https:" || source.hostname !== "firebasestorage.googleapis.com") {
      return jsonError("Only Shah Times Firebase Storage PDFs are supported.", 400);
    }

    const match = source.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (!match) return jsonError("The Firebase Storage path is invalid.", 400);

    let bucket = "";
    let objectPath = "";
    try {
      bucket = decodeURIComponent(match[1]);
      objectPath = decodeURIComponent(match[2]);
    } catch {
      return jsonError("The Firebase Storage path is malformed.", 400);
    }

    if (
      bucket !== expectedBucket ||
      !objectPath.startsWith("epapers/") ||
      objectPath.includes("..") ||
      objectPath.includes("\\")
    ) {
      return jsonError("The PDF is outside the public e-paper storage area.", 403);
    }

    const segments = objectPath.split("/");
    const epaperId = segments[1] ?? "";
    if (
      !/^[A-Za-z0-9_-]{1,150}$/.test(epaperId) ||
      segments.length !== 3 ||
      segments[2] !== `${epaperId}.pdf`
    ) {
      return jsonError("The e-paper identifier or original PDF path is invalid.", 400);
    }

    if (!(await isPublishedEdition(epaperId))) {
      return jsonError("This e-paper is not publicly available.", 404);
    }

    source.searchParams.set("alt", "media");
    const requestHeaders = new Headers();
    const range = request.headers.get("range");
    if (range && /^bytes=\d*-\d*(,\d*-\d*)*$/.test(range)) {
      requestHeaders.set("Range", range);
    }

    const upstream = await fetch(source.toString(), {
      headers: requestHeaders,
      cache: "no-store",
      redirect: "follow",
    });

    if ((!upstream.ok && upstream.status !== 206) || !upstream.body) {
      return jsonError("The original e-paper PDF could not be loaded.", upstream.status === 404 ? 404 : 502);
    }

    const headers = new Headers({
      "Content-Type": upstream.headers.get("content-type")?.includes("pdf")
        ? upstream.headers.get("content-type")!
        : "application/pdf",
      "Content-Disposition": "inline; filename=\"shah-times-epaper.pdf\"",
      "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=15",
      "X-Content-Type-Options": "nosniff",
    });

    for (const name of ["content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (!headers.has("Accept-Ranges")) headers.set("Accept-Ranges", "bytes");

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch (error) {
    console.error("Public e-paper PDF proxy error:", error);
    return jsonError("Unable to load this e-paper right now.", 500);
  }
}
