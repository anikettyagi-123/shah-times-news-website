import { Suspense } from "react";
import EpaperReader from "@/components/epaper-reader";

export default function EpaperPage() {
  return <Suspense fallback={<main className="reader-state">ई-पेपर लोड हो रहा है...</main>}><EpaperReader /></Suspense>;
}
