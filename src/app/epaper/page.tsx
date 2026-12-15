import { Suspense } from "react";
import EpaperReader from "@/components/epaper-reader";
import { getPublicEpaperBundle } from "@/lib/epaper-public";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function EpaperPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; page?: string; clip?: string }>;
}) {
  const params = await searchParams;
  const pageNumber = Math.max(1, Number(params.page) || 1);
  const bundle = await getPublicEpaperBundle(params.id);

  return (
    <Suspense fallback={<main className="reader-state">ई-पेपर लोड हो रहा है...</main>}>
      <EpaperReader bundle={bundle} initialPageNumber={pageNumber} initialClipId={params.clip ?? ""} />
    </Suspense>
  );
}
