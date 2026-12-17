import { Suspense } from "react";
import EpaperReader from "@/components/epaper-reader";
import { getPublicEpaperBundle } from "@/lib/epaper-public";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function EpaperPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; date?: string; clip?: string; page?: string }>;
}) {
  const params = await searchParams;
  const bundle = await getPublicEpaperBundle(params.id, false, params.date);

  return (
    <Suspense fallback={<main className="reader-state">ई-पेपर लोड हो रहा है...</main>}>
      <EpaperReader
        bundle={bundle}
        initialEditionId={params.id ?? ""}
        initialPageNumber={Number.parseInt(params.page ?? "1", 10) || 1}
        initialClipId={params.clip ?? ""}
      />
    </Suspense>
  );
}
