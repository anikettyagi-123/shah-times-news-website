import {
  collection,
  getDocs,
  limit,
  query,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { getPublicDb } from "@/lib/firebase-public";

export type PublicEpaper = {
  id: string;
  title: string;
  pdfUrl: string;
  publishedAt: string;
  dateKey: string;
  dateLabel: string;
  coverUrl: string | null;
  mode: string;
};

export type PublicClipping = {
  id: string;
  pageId: string;
  pageNumber: number;
  title: string;
  imageUrl: string;
  updatedAt: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PublicEpaperPage = {
  id: string;
  pageNumber: number;
  imageUrl: string;
  clippings: PublicClipping[];
};

export type PublicEpaperBundle = {
  latest: PublicEpaper | null;
  currentDayIssues: PublicEpaper[];
  archive: PublicEpaper[];
  clippings: PublicClipping[];
  pages: PublicEpaperPage[];
};

function toDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    // Keep the method bound to its Firestore Timestamp instance.
    const timestamp = value as { toDate?: () => Date };
    if (typeof timestamp.toDate === "function") {
      try {
        const date = timestamp.toDate();
        if (date instanceof Date && !Number.isNaN(date.getTime())) return date;
      } catch {
        return null;
      }
    }
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;

  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  return null;
}

function dateToIso(value: unknown): string {
  return toDate(value)?.toISOString() ?? "";
}

function indiaDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function indiaDateLabel(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00+05:30`);
  return new Intl.DateTimeFormat("hi-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function serializeEdition(doc: QueryDocumentSnapshot<DocumentData>): PublicEpaper | null {
  const data = doc.data();
  const pdfUrl = typeof data.pdfUrl === "string" ? data.pdfUrl : "";
  if (!pdfUrl) return null;

  // Older editions may not have createdAt. Try the other stored editorial
  // timestamps before skipping an edition with no reliable date at all.
  const createdAt =
    toDate(data.createdAt) ??
    toDate(data.publishedAt) ??
    toDate(data.updatedAt);

  if (!createdAt) return null;

  const dateKey = indiaDateKey(createdAt);
  return {
    id: doc.id,
    title: typeof data.title === "string" ? data.title : "शाह टाइम्स ई-पेपर",
    pdfUrl,
    publishedAt: createdAt.toISOString(),
    dateKey,
    dateLabel: indiaDateLabel(dateKey),
    coverUrl: null,
    mode: typeof data.mode === "string" ? data.mode : "upload",
  };
}

async function getEditionPages(editionId: string): Promise<PublicEpaperPage[]> {
  const db = getPublicDb();
  try {
    const pageSnapshot = await getDocs(query(
      collection(db, "epapers", editionId, "pages"),
      limit(120)
    ));
    const sortedPages = pageSnapshot.docs.map((doc) => {
      const data = doc.data();
      const suffix = Number(doc.id.match(/(\d+)$/)?.[1] ?? 9999);
      const pageNumber = Number(data.pageNumber ?? suffix);
      const pageUrl = data.previewUrl
        ?? data.pageImageUrl
        ?? data.pageImage
        ?? data.previewImageUrl
        ?? data.imageUrl
        ?? data.image
        ?? data.pageUrl;
      return {
        id: doc.id,
        pageNumber: Number.isFinite(pageNumber) ? pageNumber : 9999,
        imageUrl: typeof pageUrl === "string" ? pageUrl : "",
      };
    }).sort((a, b) => a.pageNumber - b.pageNumber);

    return await Promise.all(sortedPages.map(async (page) => {
      try {
        const clippingSnapshot = await getDocs(query(
          collection(db, "epapers", editionId, "pages", page.id, "clippings"),
          limit(30)
        ));
        const clippings: PublicClipping[] = clippingSnapshot.docs.map((doc) => {
          const data = doc.data();
          const imageUrl = data.imageUrl ?? data.clippingUrl ?? data.previewUrl;
          const number = (value: unknown) =>
            typeof value === "number" && Number.isFinite(value) ? value : 0;
          return {
            id: doc.id,
            pageId: page.id,
            pageNumber: page.pageNumber,
            title: typeof data.title === "string" ? data.title : "अखबार की प्रमुख कटिंग",
            imageUrl: typeof imageUrl === "string" ? imageUrl : "",
            updatedAt: dateToIso(data.updatedAt ?? data.createdAt),
            x: number(data.x),
            y: number(data.y),
            width: number(data.width),
            height: number(data.height),
          };
        }).filter((item) => item.imageUrl.startsWith("https://"));
        return { ...page, clippings };
      } catch (error) {
        console.warn(`Public clippings for ${editionId}/${page.id} could not be read.`, error);
        return { ...page, clippings: [] };
      }
    }));
  } catch (error) {
    console.warn(`Public e-paper pages for ${editionId} could not be read.`, error);
    return [];
  }
}

/**
 * Reads every published edition, groups multiple uploads by their Firestore
 * createdAt date in Asia/Kolkata, and loads clipping/page previews for the
 * selected edition (or the newest edition on the homepage).
 */
export async function getPublicEpaperBundle(selectedEditionId?: string): Promise<PublicEpaperBundle> {
  try {
    const db = getPublicDb();
    const snapshot = await getDocs(query(
      collection(db, "epapers"),
      where("status", "==", "published"),
      limit(300)
    ));

    const editions = snapshot.docs
      .map(serializeEdition)
      .filter((item): item is PublicEpaper => Boolean(item))
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

    if (!editions.length) {
      return { latest: null, currentDayIssues: [], archive: [], clippings: [], pages: [] };
    }

    const selected = selectedEditionId
      ? editions.find((item) => item.id === selectedEditionId) ?? editions[0]
      : editions[0];
    const currentDayIssues = editions.filter((item) => item.dateKey === selected.dateKey);
    const archive = editions.filter((item) => item.dateKey !== selected.dateKey);

    const pages = await getEditionPages(selected.id);
    const firstPage = pages.find((page) => page.imageUrl.startsWith("https://"));
    const selectedWithCover = firstPage ? { ...selected, coverUrl: firstPage.imageUrl } : selected;
    const clippings = pages.flatMap((page) => page.clippings)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

    return {
      latest: selectedWithCover,
      currentDayIssues,
      archive,
      clippings,
      pages: pages.filter((page) => page.imageUrl.startsWith("https://")),
    };
  } catch (error) {
    console.error("Published e-paper data could not be loaded. Check Firestore read rules.", error);
    return { latest: null, currentDayIssues: [], archive: [], clippings: [], pages: [] };
  }
}
