import "server-only";

import { unstable_cache } from "next/cache";
import {
  firestoreEquals,
  getPublicFirestoreDocument,
  queryPublicFirestore,
  type PublicFirestoreDocument,
} from "@/lib/firestore-public-rest";

type DocumentData = Record<string, any>;

const EPAPER_EDITION_FIELDS = [
  "title", "pdfUrl", "publishedAt", "createdAt", "updatedAt", "coverUrl",
  "coverImageUrl", "thumbnailUrl", "mode", "status",
];
const EPAPER_PAGE_FIELDS = [
  "pageNumber", "previewUrl", "pageImageUrl", "pageImage", "previewImageUrl",
  "imageUrl", "image", "pageUrl", "publicClippings",
];
const EPAPER_CLIPPING_FIELDS = [
  "title", "imageUrl", "clippingUrl", "previewUrl", "updatedAt", "createdAt",
  "x", "y", "width", "height",
];

export type PublicEpaper = {
  id: string;
  title: string;
  pdfUrl: string;
  publishedAt: string;
  dateKey: string;
  dateLabel: string;
  coverUrl: string | null;
  /** `upload` = PDF-only; `clipping` = page previews with selectable clipping regions. */
  mode: "upload" | "clipping";
};

export type PublicEpaperDateGroup = {
  dateKey: string;
  dateLabel: string;
  editions: PublicEpaper[];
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
  editionId?: string;
  editionTitle?: string;
  editionDateLabel?: string;
};

export type PublicEpaperPage = {
  id: string;
  pageNumber: number;
  imageUrl: string;
  clippings: PublicClipping[];
};

export type PublicEpaperClippingGroup = {
  edition: PublicEpaper;
  clippings: PublicClipping[];
};

export type PublicEpaperBundle = {
  latest: PublicEpaper | null;
  currentDayIssues: PublicEpaper[];
  archive: PublicEpaper[];
  availableDates: PublicEpaperDateGroup[];
  clippings: PublicClipping[];
  /** First-page clippings grouped by the two most recent clipping-mode editions. */
  homeClippingGroups: PublicEpaperClippingGroup[];
  /** Flattened compatibility field for older components. */
  homeClippings: PublicClipping[];
  pages: PublicEpaperPage[];
};

function toDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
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

function todayIndiaDateKey(): string {
  return indiaDateKey(new Date());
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

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function imageFromPageData(data: DocumentData): string {
  const candidate =
    data.previewUrl ??
    data.pageImageUrl ??
    data.pageImage ??
    data.previewImageUrl ??
    data.imageUrl ??
    data.image ??
    data.pageUrl;
  return typeof candidate === "string" && candidate.startsWith("https://") ? candidate : "";
}

function serializeEdition(docSnapshot: PublicFirestoreDocument): PublicEpaper | null {
  const data = docSnapshot.data();
  const pdfUrl = stringValue(data.pdfUrl);
  if (!pdfUrl.startsWith("https://")) return null;

  // CMS timestamps are authoritative. Never replace a missing upload date with today's date.
  const createdAt =
    toDate(data.createdAt) ??
    toDate(data.publishedAt) ??
    toDate(data.updatedAt);

  if (!createdAt) return null;
  const dateKey = indiaDateKey(createdAt);
  const rawMode = stringValue(data.mode).toLowerCase();

  return {
    id: docSnapshot.id,
    title: stringValue(data.title) || "शाह टाइम्स ई-पेपर",
    pdfUrl,
    publishedAt: createdAt.toISOString(),
    dateKey,
    dateLabel: indiaDateLabel(dateKey),
    coverUrl:
      stringValue(data.coverUrl) ||
      stringValue(data.coverImageUrl) ||
      stringValue(data.thumbnailUrl) ||
      null,
    mode: rawMode === "clipping" ? "clipping" : "upload",
  };
}

function serializeClippingData(
  id: string,
  data: DocumentData,
  pageId: string,
  pageNumber: number,
): PublicClipping | null {
  const imageUrl = data.imageUrl ?? data.clippingUrl ?? data.previewUrl;
  if (typeof imageUrl !== "string" || !imageUrl.startsWith("https://")) return null;
  const number = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ? value : 0;

  return {
    id,
    pageId,
    pageNumber,
    title: stringValue(data.title) || "अखबार की प्रमुख कटिंग",
    imageUrl,
    updatedAt: dateToIso(data.updatedAt ?? data.createdAt),
    x: number(data.x),
    y: number(data.y),
    width: number(data.width),
    height: number(data.height),
  };
}

function serializeClipping(
  docSnapshot: PublicFirestoreDocument,
  pageId: string,
  pageNumber: number,
): PublicClipping | null {
  return serializeClippingData(docSnapshot.id, docSnapshot.data(), pageId, pageNumber);
}

/**
 * CMS-maintained page projection. Keeping the clipping summaries on the page
 * document lets the reader fetch page metadata and clipping positions in one
 * query instead of issuing one additional subcollection query per page.
 * `null` means the page has not been migrated yet and should use the legacy
 * subcollection fallback; an empty array means it was migrated and has no clips.
 */
function getEmbeddedPageClippings(
  data: DocumentData,
  pageId: string,
  pageNumber: number,
): PublicClipping[] | null {
  if (!Array.isArray(data.publicClippings)) return null;
  return data.publicClippings
    .slice(0, 30)
    .flatMap((value: unknown, index: number) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return [];
      const clipping = value as DocumentData;
      const id = stringValue(clipping.id) || `clip-${index + 1}`;
      const item = serializeClippingData(id, clipping, pageId, pageNumber);
      return item ? [item] : [];
    })
    .sort((a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt));
}

type PageClippingLoader = (
  editionId: string,
  pageId: string,
  pageNumber: number,
  pageData?: DocumentData,
) => Promise<PublicClipping[]>;

async function getPageClippings(
  editionId: string,
  pageId: string,
  pageNumber: number,
): Promise<PublicClipping[]> {
  try {
    const clippingSnapshot = await queryPublicFirestore(
      ["epapers", editionId, "pages", pageId, "clippings"],
      EPAPER_CLIPPING_FIELDS,
      undefined,
      30,
    );
    return clippingSnapshot
      .map((item) => serializeClipping(item, pageId, pageNumber))
      .filter((item): item is PublicClipping => Boolean(item))
      .sort((a, b) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt));
  } catch (error) {
    console.warn(`Public clippings for ${editionId}/${pageId} could not be read.`, error);
    return [];
  }
}

async function getEditionFirstPage(
  editionId: string,
  loadClippings: PageClippingLoader = getPageClippings,
  includeClippings = true,
): Promise<PublicEpaperPage | null> {
  try {
    let pageId = "page-1";
    let pageSnapshot = await getPublicFirestoreDocument(
      ["epapers", editionId, "pages", pageId],
      EPAPER_PAGE_FIELDS,
    );

    // Support older page IDs while preferring the CMS's canonical page-1 ID.
    if (!pageSnapshot) {
      const fallback = await queryPublicFirestore(
        ["epapers", editionId, "pages"],
        EPAPER_PAGE_FIELDS,
        firestoreEquals("pageNumber", 1),
        1,
      );
      const fallbackDoc = fallback[0];
      if (!fallbackDoc) return null;
      pageId = fallbackDoc.id;
      const data = fallbackDoc.data();
      const clippings = includeClippings
        ? await loadClippings(editionId, pageId, 1, data)
        : [];
      return {
        id: pageId,
        pageNumber: 1,
        imageUrl: imageFromPageData(data),
        clippings,
      };
    }

    const data = pageSnapshot.data();
    if (!data) return null;
    const pageNumber = Number(data.pageNumber ?? 1);
    const clippings = includeClippings
      ? await loadClippings(
          editionId,
          pageId,
          Number.isFinite(pageNumber) ? pageNumber : 1,
          data,
        )
      : [];
    return {
      id: pageId,
      pageNumber: Number.isFinite(pageNumber) ? pageNumber : 1,
      imageUrl: imageFromPageData(data),
      clippings,
    };
  } catch (error) {
    console.warn(`First page for public e-paper ${editionId} could not be read.`, error);
    return null;
  }
}

async function getEditionPages(
  editionId: string,
  loadClippings: PageClippingLoader = getPageClippings,
): Promise<PublicEpaperPage[]> {
  try {
    const pageSnapshot = await queryPublicFirestore(
      ["epapers", editionId, "pages"],
      EPAPER_PAGE_FIELDS,
      undefined,
      120,
    );

    const sortedPages = pageSnapshot.map((page) => {
      const data = page.data();
      const suffix = Number(page.id.match(/(\d+)$/)?.[1] ?? 9999);
      const pageNumber = Number(data.pageNumber ?? suffix);
      return {
        id: page.id,
        pageNumber: Number.isFinite(pageNumber) ? pageNumber : 9999,
        imageUrl: imageFromPageData(data),
        data,
      };
    }).sort((a, b) => a.pageNumber - b.pageNumber);

    return await Promise.all(sortedPages.map(async (page) => ({
      id: page.id,
      pageNumber: page.pageNumber,
      imageUrl: page.imageUrl,
      clippings: await loadClippings(editionId, page.id, page.pageNumber, page.data),
    })));
  } catch (error) {
    console.warn(`Public e-paper pages for ${editionId} could not be read.`, error);
    return [];
  }
}

/**
 * Loads published editions and groups them by their Firestore timestamp in
 * Asia/Kolkata. If today has no edition, the most recent earlier date is used.
 */
async function loadPublicEpaperBundle(
  selectedEditionId?: string,
  includeHomepageClippings = false,
  selectedDateKey?: string,
): Promise<PublicEpaperBundle> {
  const empty: PublicEpaperBundle = {
    latest: null,
    currentDayIssues: [],
    archive: [],
    availableDates: [],
    clippings: [],
    homeClippingGroups: [],
    homeClippings: [],
    pages: [],
  };

  try {
    const snapshot = await queryPublicFirestore(
      ["epapers"],
      EPAPER_EDITION_FIELDS,
      firestoreEquals("status", "published"),
      300,
    );

    const todayKey = todayIndiaDateKey();
    const editions = snapshot
      .map(serializeEdition)
      .filter((item): item is PublicEpaper => Boolean(item))
      .filter((item) => item.dateKey <= todayKey)
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

    if (!editions.length) return empty;

    const dateMap = new Map<string, PublicEpaper[]>();
    for (const edition of editions) {
      const group = dateMap.get(edition.dateKey) ?? [];
      group.push(edition);
      dateMap.set(edition.dateKey, group);
    }

    const availableDates: PublicEpaperDateGroup[] = [...dateMap.entries()].map(([dateKey, group]) => ({
      dateKey,
      dateLabel: indiaDateLabel(dateKey),
      editions: group,
    }));

    const validRequestedDate =
      selectedDateKey && /^\d{4}-\d{2}-\d{2}$/.test(selectedDateKey) && dateMap.has(selectedDateKey)
        ? selectedDateKey
        : "";
    const selected =
      (selectedEditionId ? editions.find((item) => item.id === selectedEditionId) : null) ??
      (validRequestedDate ? dateMap.get(validRequestedDate)?.[0] : null) ??
      editions[0];

    const clippingPromises = new Map<string, Promise<PublicClipping[]>>();
    const loadClippings: PageClippingLoader = (editionId, pageId, pageNumber, pageData) => {
      const embedded = pageData
        ? getEmbeddedPageClippings(pageData, pageId, pageNumber)
        : null;
      if (embedded !== null) return Promise.resolve(embedded);

      const key = `${editionId}/${pageId}`;
      let pending = clippingPromises.get(key);
      if (!pending) {
        pending = getPageClippings(editionId, pageId, pageNumber);
        clippingPromises.set(key, pending);
      }
      return pending;
    };

    const firstPagePromises = new Map<string, Promise<PublicEpaperPage | null>>();
    const firstPageFor = (editionId: string, includeClippings: boolean) => {
      const cacheKey = `${editionId}:${includeClippings ? "with-clips" : "preview-only"}`;
      let pending = firstPagePromises.get(cacheKey);
      if (!pending) {
        pending = getEditionFirstPage(editionId, loadClippings, includeClippings);
        firstPagePromises.set(cacheKey, pending);
      }
      return pending;
    };

    const rawCurrentDayIssues = dateMap.get(selected.dateKey) ?? [];
    const currentDayIssues = await Promise.all(rawCurrentDayIssues.map(async (edition) => {
      if (edition.coverUrl) return edition;
      // Archive cards need only the first-page image; do not fetch clipping
      // subcollections until a clipping section or the reader actually needs them.
      const firstPage = await firstPageFor(edition.id, false);
      return { ...edition, coverUrl: firstPage?.imageUrl || null };
    }));

    const archive = editions.filter((item) => item.dateKey !== selected.dateKey);

    // Homepage: use the two most recently uploaded clipping-mode editions which
    // actually contain first-page clippings. Show the older of those two first.
    const homeClippingGroups: PublicEpaperClippingGroup[] = [];
    if (includeHomepageClippings) {
      const candidates = editions.filter((item) => item.mode === "clipping").slice(0, 12);
      const candidatePages = await Promise.all(candidates.map(async (edition) => ({
        edition,
        page: await firstPageFor(edition.id, true),
      })));
      const eligible = candidatePages
        .filter((entry) => Boolean(entry.page?.clippings.length))
        .slice(0, 2)
        .sort((a, b) => Date.parse(a.edition.publishedAt) - Date.parse(b.edition.publishedAt));

      for (const entry of eligible) {
        const page = entry.page!;
        const edition = {
          ...entry.edition,
          coverUrl: entry.edition.coverUrl || page.imageUrl || page.clippings[0]?.imageUrl || null,
        };
        const clippings = page.clippings.slice(0, 6).map((clip) => ({
          ...clip,
          editionId: edition.id,
          editionTitle: edition.title,
          editionDateLabel: edition.dateLabel,
        }));
        homeClippingGroups.push({ edition, clippings });
      }
    }

    // The date archive needs only first-page covers. Load every page and its
    // clipping coordinates only after a visitor opens a particular edition.
    const pages = selectedEditionId ? await getEditionPages(selected.id, loadClippings) : [];
    const clippings = pages.flatMap((page) =>
      page.clippings.map((clip) => ({
        ...clip,
        editionId: selected.id,
        editionTitle: selected.title,
        editionDateLabel: selected.dateLabel,
      }))
    ).sort((a, b) =>
      a.pageNumber - b.pageNumber || Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
    );

    const firstPage = pages.find((page) => page.pageNumber === 1);
    const firstPageFromLookup = firstPage ?? await firstPageFor(selected.id, false);
    const coverUrl =
      selected.coverUrl ||
      firstPageFromLookup?.imageUrl ||
      null;
    const selectedWithCover = { ...selected, coverUrl };

    return {
      latest: selectedWithCover,
      currentDayIssues,
      archive,
      availableDates,
      clippings,
      homeClippingGroups,
      homeClippings: homeClippingGroups.flatMap((group) => group.clippings),
      pages,
    };
  } catch (error) {
    console.error("Published e-paper data could not be loaded. Check Firestore read rules.", error);
    return empty;
  }
}


const getCachedPublicEpaperBundle = unstable_cache(
  async (selectedEditionId: string, includeHomepageClippings: boolean, selectedDateKey: string) =>
    loadPublicEpaperBundle(
      selectedEditionId || undefined,
      includeHomepageClippings,
      selectedDateKey || undefined,
    ),
  ["shah-times-public-epaper-bundle-v2"],
  {
    revalidate: 3600,
    tags: ["public-epapers", "public-site"],
  },
);

/**
 * Cache edition metadata, first-page previews and clipping metadata by the
 * selected edition. The PDF itself remains a direct Storage stream and is not
 * copied into the Firestore/Next.js data cache.
 */
export function getPublicEpaperBundle(
  selectedEditionId?: string,
  includeHomepageClippings = false,
  selectedDateKey?: string,
): Promise<PublicEpaperBundle> {
  return getCachedPublicEpaperBundle(
    selectedEditionId ?? "",
    includeHomepageClippings,
    selectedDateKey ?? "",
  );
}
