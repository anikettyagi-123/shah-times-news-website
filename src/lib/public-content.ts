import "server-only";

import { unstable_cache } from "next/cache";
import {
  firestoreAnd,
  firestoreEquals,
  firestoreOr,
  getPublicFirestoreDocument,
  queryPublicFirestore,
  type FirestoreRestFilter,
  type PublicFirestoreDocument,
} from "@/lib/firestore-public-rest";
import { slugifyCategory } from "@/lib/public-content-shared";

export {
  getTagStories,
  isEditorialReservedTag,
  isMainHeadlineTag,
  normalizeRouteSlug,
  resolveTagName,
  slugifyCategory,
  tagHref,
} from "@/lib/public-content-shared";

const PUBLIC_CACHE_SECONDS = 3600;
const MAX_PUBLIC_DOCUMENTS = 10_000;
const PUBLIC_NEWS_PAGE_SIZE = 500;
const MAX_PUBLIC_NEWS_PAGES = Math.ceil(MAX_PUBLIC_DOCUMENTS / PUBLIC_NEWS_PAGE_SIZE);

type DocumentData = Record<string, any>;

// These are the only fields required to draw cards, listings, navigation and
// search. Large article bodies, reporter biographies, galleries and SEO maps
// are deliberately excluded from list queries at the Firestore API itself.
const PUBLIC_NEWS_LIST_FIELDS = [
  "title", "titleHtml", "slug", "category", "categoryId", "categorySlug",
  "summary", "summaryHtml", "tags", "tagIds", "imageUrl", "location",
  "reporterName", "reporterProfile.name", "authorName",
  "createdAt", "publishedAt", "updatedAt", "readTime",
];

const PUBLIC_NEWS_VISIBILITY_FIELDS = ["status", "isPublished", "published"];
const PUBLIC_ARTICLE_FIELDS = [
  ...PUBLIC_NEWS_LIST_FIELDS,
  ...PUBLIC_NEWS_VISIBILITY_FIELDS,
  "viewCount", "content", "contentHtml",
  "seo.title", "seo.metaDescription", "seo.ogImage", "seo.ogTitle", "seo.ogDescription",
];

export const PUBLIC_CACHE_TAGS = {
  site: "public-site",
  news: "public-news",
  newsIndex: "public-news-index",
  taxonomy: "public-taxonomy",
  media: "public-media",
  specialCoverage: "public-special-coverage",
} as const;

export type PublicCategory = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
};

export type PublicNewsItem = {
  id: string;
  title: string;
  titleHtml: string;
  slug: string;
  category: string;
  categoryId: string;
  categorySlug: string;
  summary: string;
  summaryHtml: string;
  content: string;
  contentHtml: string;
  tags: string[];
  tagIds: string[];
  imageUrl: string;
  location: string;
  reporterName: string;
  reporterProfile: { name?: string; designation?: string; bio?: string } | null;
  authorName: string;
  status: string;
  viewCount: number;
  createdAt: string;
  publishedAt: string;
  updatedAt: string;
  readTime: string;
  seo: Record<string, string>;
};

export type PublicLiveNews = {
  id: string;
  text: string;
  createdAt: string;
};

export type PublicMediaItem = {
  id: string;
  title: string;
  kind: "video" | "short";
  youtubeUrl: string;
  youtubeVideoId: string;
  thumbnailUrl: string;
  createdAt: string;
};

export type PublicSpecialCoverage = {
  id: string;
  title: string;
  coverImageUrl: string;
  createdAt: string;
  news: PublicNewsItem[];
};

export type PublicSiteData = {
  news: PublicNewsItem[];
  categories: PublicCategory[];
  liveNews: PublicLiveNews[];
  videos: PublicMediaItem[];
  shorts: PublicMediaItem[];
  specialCoverage: PublicSpecialCoverage[];
  tags: string[];
};

export type PublicHeaderData = {
  categories: PublicCategory[];
  liveNews: PublicLiveNews[];
  tags: string[];
};

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function timestampToDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    const timestamp = value as { toDate?: () => Date };
    if (typeof timestamp.toDate === "function") {
      try {
        const date = timestamp.toDate();
        return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
      } catch {
        return null;
      }
    }
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;

  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function isoDate(value: unknown): string {
  return timestampToDate(value)?.toISOString() ?? "";
}

function wordCount(value: string): number {
  return value.trim().split(/\s+/u).filter(Boolean).length;
}

function plainTextFromHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function estimateReadTime(content: string, contentHtml: string): string {
  const text = content || plainTextFromHtml(contentHtml);
  const minutes = Math.max(1, Math.ceil(wordCount(text) / 180));
  return `${minutes} मिनट पढ़ें`;
}

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object" && "name" in item) {
        return typeof item.name === "string" ? item.name.trim() : "";
      }
      return "";
    })
    .filter(Boolean)
    .filter((item, index, all) =>
      all.findIndex((other) =>
        other.toLocaleLowerCase("hi-IN") === item.toLocaleLowerCase("hi-IN")
      ) === index
    );
}

function isPublished(data: DocumentData): boolean {
  const status = asString(data.status).trim().toLowerCase();
  return ["published", "approved", "live"].includes(status)
    || data.isPublished === true
    || data.published === true;
}

function serializeNewsData(id: string, data: DocumentData): PublicNewsItem {
  const title = asString(data.title, "शीर्षक उपलब्ध नहीं");
  const summary = asString(data.summary);
  const content = asString(data.content);
  const contentHtml = asString(data.contentHtml);
  const reporterProfile = data.reporterProfile && typeof data.reporterProfile === "object"
    ? data.reporterProfile as PublicNewsItem["reporterProfile"]
    : null;
  const publishedAt = isoDate(data.publishedAt) || isoDate(data.createdAt);
  const createdAt = isoDate(data.createdAt) || publishedAt;
  const category = asString(data.category, "अन्य");

  return {
    id,
    title,
    titleHtml: asString(data.titleHtml),
    slug: asString(data.slug, id),
    category,
    categoryId: asString(data.categoryId),
    categorySlug: asString(data.categorySlug) || slugifyCategory(category),
    summary,
    summaryHtml: asString(data.summaryHtml),
    content,
    contentHtml,
    tags: normalizeTags(data.tags),
    tagIds: normalizeTags(data.tagIds),
    imageUrl: asString(data.imageUrl),
    location: asString(data.location),
    reporterName: asString(data.reporterName)
      || asString(reporterProfile?.name)
      || asString(data.authorName),
    reporterProfile,
    authorName: asString(data.authorName),
    status: asString(data.status, "published"),
    viewCount: Number.isSafeInteger(data.viewCount) && data.viewCount >= 0 ? data.viewCount : 0,
    createdAt,
    publishedAt,
    updatedAt: isoDate(data.updatedAt) || createdAt,
    readTime: asString(data.readTime) || estimateReadTime(content, contentHtml),
    seo: data.seo && typeof data.seo === "object" ? data.seo as Record<string, string> : {},
  };
}

function serializeNews(docSnapshot: PublicFirestoreDocument): PublicNewsItem {
  return serializeNewsData(docSnapshot.id, docSnapshot.data());
}

/**
 * Keep the legacy fallback compatible. The query itself now uses a Firestore
 * field projection, so large article bodies, SEO maps, reporter biographies
 * and galleries are never transferred for listing/search requests.
 */
function toPublicListingItem(story: PublicNewsItem): PublicNewsItem {
  return {
    ...story,
    content: "",
    contentHtml: "",
    reporterProfile: null,
    seo: {},
  };
}
/**
 * The public index intentionally contains only fields needed by cards, lists,
 * navigation and search. Full article HTML stays in /news/{id}.
 *
 * The CMS will set publicConfig/newsIndex.ready=true only after the backfill
 * has completed. Until then the website keeps the legacy news collection as
 * a compatibility fallback.
 */
function serializeNewsIndex(docSnapshot: PublicFirestoreDocument): PublicNewsItem {
  const data = docSnapshot.data();
  const title = asString(data.title, "शीर्षक उपलब्ध नहीं");
  const summary = asString(data.summary);
  const publishedAt = isoDate(data.publishedAt) || isoDate(data.createdAt);
  const createdAt = isoDate(data.createdAt) || publishedAt;
  const category = asString(data.category, "अन्य");

  return {
    id: docSnapshot.id,
    title,
    titleHtml: asString(data.titleHtml),
    slug: asString(data.slug, docSnapshot.id),
    category,
    categoryId: asString(data.categoryId),
    categorySlug: asString(data.categorySlug) || slugifyCategory(category),
    summary,
    summaryHtml: asString(data.summaryHtml),
    content: "",
    contentHtml: "",
    tags: normalizeTags(data.tags),
    tagIds: normalizeTags(data.tagIds),
    imageUrl: asString(data.imageUrl),
    location: asString(data.location),
    reporterName: asString(data.reporterName) || asString(data.authorName),
    reporterProfile: null,
    authorName: asString(data.authorName),
    status: "published",
    viewCount: Number.isSafeInteger(Number(data.viewCount)) && Number(data.viewCount) >= 0
      ? Number(data.viewCount)
      : 0,
    createdAt,
    publishedAt,
    updatedAt: isoDate(data.updatedAt) || createdAt,
    readTime: asString(data.readTime) || estimateReadTime(summary, ""),
    seo: {},
  };
}

function publicNewsFilter(): FirestoreRestFilter {
  return firestoreOr(
    firestoreEquals("status", "published"),
    firestoreEquals("status", "approved"),
    firestoreEquals("status", "live"),
    firestoreEquals("isPublished", true),
    firestoreEquals("published", true),
  );
}

async function fetchNewsIndexReady(): Promise<boolean> {
  try {
    const document = await getPublicFirestoreDocument(["publicConfig", "newsIndex"], ["ready"]);
    return document?.data().ready === true;
  } catch (error) {
    console.warn("Public news index readiness could not be checked; using the legacy news collection.", error);
    return false;
  }
}

const getCachedNewsIndexReady = unstable_cache(
  fetchNewsIndexReady,
  ["shah-times-public-news-index-ready-v1"],
  { revalidate: PUBLIC_CACHE_SECONDS, tags: [PUBLIC_CACHE_TAGS.newsIndex] },
);

async function fetchPublishedNewsPage(
  collectionName: "news" | "publicNewsIndex",
  cursorId: string,
): Promise<PublicNewsItem[]> {
  const isIndex = collectionName === "publicNewsIndex";
  const documents = await queryPublicFirestore(
    [collectionName],
    PUBLIC_NEWS_LIST_FIELDS,
    isIndex ? firestoreEquals("status", "published") : publicNewsFilter(),
    PUBLIC_NEWS_PAGE_SIZE,
    cursorId || undefined,
  );

  return documents.map(isIndex ? serializeNewsIndex : serializeNews);
}

// Keep each persistent cache object comfortably below Next.js's 2 MB data
// cache item limit. The page cursor is part of unstable_cache's key arguments,
// so each batch is fetched from Firestore only when that batch expires.
const getCachedPublishedNewsPage = unstable_cache(
  async (collectionName: "news" | "publicNewsIndex", cursorId: string) =>
    fetchPublishedNewsPage(collectionName, cursorId),
  ["shah-times-published-news-projection-page-v5"],
  {
    revalidate: PUBLIC_CACHE_SECONDS,
    tags: [PUBLIC_CACHE_TAGS.news, PUBLIC_CACHE_TAGS.newsIndex, PUBLIC_CACHE_TAGS.site],
  },
);

async function fetchPublishedNews(): Promise<PublicNewsItem[]> {
  const indexReady = await getCachedNewsIndexReady();
  const collectionName = indexReady ? "publicNewsIndex" : "news";
  const stories: PublicNewsItem[] = [];
  let cursorId = "";

  for (let page = 0; page < MAX_PUBLIC_NEWS_PAGES; page += 1) {
    const batch = await getCachedPublishedNewsPage(collectionName, cursorId);
    stories.push(...batch);
    if (batch.length < PUBLIC_NEWS_PAGE_SIZE) break;
    cursorId = batch[batch.length - 1].id;
  }

  return stories.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function getPublishedNews(): Promise<PublicNewsItem[]> {
  return fetchPublishedNews();
}

/**
 * Search reuses the individually cached, field-projected news batches above.
 * Do not cache the full match array separately: common terms can return many
 * stories and exceed Next.js's 2 MB per-item Data Cache limit.
 */
export async function searchPublicNews(rawTerm: string): Promise<PublicNewsItem[]> {
  const term = rawTerm.trim().toLocaleLowerCase("hi-IN");
  const news = await getPublishedNews();
  return news.filter((story) => [
    story.title,
    story.summary,
    story.category,
    story.location,
    story.reporterName,
    ...story.tags,
  ].join(" ").toLocaleLowerCase("hi-IN").includes(term));
}

async function fetchPublicNewsBySlug(slug: string): Promise<PublicNewsItem | null> {
  const decodedSlug = (() => {
    try { return decodeURIComponent(slug); } catch { return slug; }
  })();

  try {
    const indexReady = await getCachedNewsIndexReady();
    const sourceCollection = indexReady ? "publicNewsIndex" : "news";
    const slugFilter = firestoreEquals("slug", decodedSlug);
    const filter = indexReady
      ? firestoreAnd(slugFilter, firestoreEquals("status", "published"))
      : firestoreAnd(slugFilter, publicNewsFilter());
    const matches = await queryPublicFirestore(
      [sourceCollection],
      PUBLIC_NEWS_LIST_FIELDS,
      filter,
      1,
    );

    let summary = matches[0]
      ? (indexReady ? serializeNewsIndex(matches[0]) : serializeNews(matches[0]))
      : null;

    // Older CMS entries sometimes use the Firestore ID as the route and do not
    // contain a separate slug field. Preserve that URL behavior with one
    // projected document read rather than scanning the complete news listing.
    if (!summary) {
      const byId = await getPublicFirestoreDocument(
        ["news", decodedSlug],
        [...PUBLIC_NEWS_LIST_FIELDS, ...PUBLIC_NEWS_VISIBILITY_FIELDS],
      );
      if (byId && isPublished(byId.data())) summary = serializeNews(byId);
    }
    if (!summary) return null;

    // The full article is fetched only for this specific article page, and the
    // field mask still omits unrelated large fields such as galleries/assets.
    const snapshot = await getPublicFirestoreDocument(["news", summary.id], PUBLIC_ARTICLE_FIELDS);
    if (!snapshot) return null;
    const data = snapshot.data();
    if (!isPublished(data)) return null;
    return serializeNewsData(snapshot.id, data);
  } catch (error) {
    console.warn(`Public article ${decodedSlug} could not be loaded.`, error);
    return null;
  }
}

const getCachedPublicNewsBySlug = unstable_cache(
  fetchPublicNewsBySlug,
  ["shah-times-public-news-detail-v2"],
  {
    revalidate: PUBLIC_CACHE_SECONDS,
    tags: [PUBLIC_CACHE_TAGS.news, PUBLIC_CACHE_TAGS.newsIndex, PUBLIC_CACHE_TAGS.site],
  },
);

export function getPublicNewsBySlug(slug: string): Promise<PublicNewsItem | null> {
  return getCachedPublicNewsBySlug(slug);
}

async function fetchPublicCategories(news?: PublicNewsItem[]): Promise<PublicCategory[]> {
  let documents: PublicFirestoreDocument[] = [];
  try {
    documents = await queryPublicFirestore(
      ["categories"],
      ["name", "slug", "active", "status"],
      firestoreEquals("active", true),
      300,
    );
  } catch (error) {
    console.warn("Public categories could not be loaded. Check Firestore read rules.", error);
  }

  const categories: PublicCategory[] = documents
    .map((item) => {
      const data = item.data();
      const name = asString(data.name).trim();
      return {
        id: item.id,
        name,
        slug: asString(data.slug) || slugifyCategory(name) || item.id,
        active: data.active !== false && data.status !== "inactive",
      };
    })
    .filter((item) => item.name && item.active);

  const byName = new Map(categories.map((item) => [item.name.toLocaleLowerCase("hi-IN"), item]));
  for (const story of news ?? []) {
    const key = story.category.toLocaleLowerCase("hi-IN");
    if (!byName.has(key) && story.category) {
      const fallback: PublicCategory = {
        id: story.categoryId || slugifyCategory(story.category),
        name: story.category,
        slug: story.categorySlug || slugifyCategory(story.category),
        active: true,
      };
      categories.push(fallback);
      byName.set(key, fallback);
    }
  }

  const newsCategoryIds = news ? new Set(news.map((item) => item.categoryId).filter(Boolean)) : null;
  const newsCategoryNames = news ? new Set(news.map((item) => item.category.toLocaleLowerCase("hi-IN"))) : null;
  const withNews = news
    ? categories.filter((item) =>
        (item.id && newsCategoryIds?.has(item.id)) ||
        newsCategoryNames?.has(item.name.toLocaleLowerCase("hi-IN"))
      )
    : categories;

  return withNews.sort((a, b) => a.name.localeCompare(b.name, "hi"));
}

function serializeLive(docSnapshot: PublicFirestoreDocument): PublicLiveNews {
  const data = docSnapshot.data();
  return { id: docSnapshot.id, text: asString(data.text), createdAt: isoDate(data.createdAt) };
}

async function fetchActiveLiveNews(): Promise<PublicLiveNews[]> {
  const docs = await queryPublicFirestore(
    ["liveNews"],
    ["text", "createdAt", "active"],
    firestoreEquals("active", true),
    500,
  );

  return docs.map(serializeLive).filter((item) => item.text)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

const getCachedLiveNews = unstable_cache(
  fetchActiveLiveNews,
  ["shah-times-public-live-news-v2"],
  { revalidate: PUBLIC_CACHE_SECONDS, tags: [PUBLIC_CACHE_TAGS.site, PUBLIC_CACHE_TAGS.media] },
);

export function getPublicLiveNews(): Promise<PublicLiveNews[]> {
  return getCachedLiveNews();
}

async function fetchPublicMediaPage(
  name: "videos" | "shorts",
  kind: "video" | "short",
  cursorId: string,
): Promise<PublicMediaItem[]> {
  const docs = await queryPublicFirestore(
    [name],
    ["title", "youtubeUrl", "youtubeVideoId", "thumbnailUrl", "createdAt"],
    firestoreEquals("status", "published"),
    PUBLIC_NEWS_PAGE_SIZE,
    cursorId || undefined,
  );

  return docs.map((item) => {
    const data = item.data();
    const videoId = asString(data.youtubeVideoId);
    return {
      id: item.id,
      title: asString(data.title, kind === "short" ? "शाह टाइम्स शॉर्ट्स" : "शाह टाइम्स वीडियो"),
      kind,
      youtubeUrl: asString(data.youtubeUrl) || (videoId
        ? `https://www.youtube.com/${kind === "short" ? "shorts" : "watch?v="}${videoId}`
        : ""),
      youtubeVideoId: videoId,
      thumbnailUrl: asString(data.thumbnailUrl) || (videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : ""),
      createdAt: isoDate(data.createdAt),
    };
  }).filter((item) => item.youtubeUrl);
}

const getCachedPublicMediaPage = unstable_cache(
  async (name: "videos" | "shorts", kind: "video" | "short", cursorId: string) =>
    fetchPublicMediaPage(name, kind, cursorId),
  ["shah-times-public-media-projection-page-v3"],
  { revalidate: PUBLIC_CACHE_SECONDS, tags: [PUBLIC_CACHE_TAGS.media, PUBLIC_CACHE_TAGS.site] },
);

async function fetchPublicMedia(name: "videos" | "shorts", kind: "video" | "short"): Promise<PublicMediaItem[]> {
  const items: PublicMediaItem[] = [];
  let cursorId = "";
  for (let page = 0; page < MAX_PUBLIC_NEWS_PAGES; page += 1) {
    const batch = await getCachedPublicMediaPage(name, kind, cursorId);
    items.push(...batch);
    if (batch.length < PUBLIC_NEWS_PAGE_SIZE) break;
    cursorId = batch[batch.length - 1].id;
  }
  return items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function getPublicMedia(name: "videos" | "shorts", kind: "video" | "short"): Promise<PublicMediaItem[]> {
  return fetchPublicMedia(name, kind);
}

type PublicSpecialCoverageRecord = {
  id: string;
  title: string;
  coverImageUrl: string;
  createdAt: string;
  newsIds: string[];
};

async function fetchPublicSpecialCoverageRecords(): Promise<PublicSpecialCoverageRecord[]> {
  const docs = await queryPublicFirestore(
    ["specialCoverage"],
    ["title", "coverImageUrl", "createdAt", "newsIds", "active"],
    firestoreEquals("active", true),
    1000,
  );

  return docs.map((item) => {
    const data = item.data();
    return {
      id: item.id,
      title: asString(data.title, "विशेष कवरेज"),
      coverImageUrl: asString(data.coverImageUrl),
      createdAt: isoDate(data.createdAt),
      newsIds: Array.isArray(data.newsIds)
        ? data.newsIds.filter((id): id is string => typeof id === "string")
        : [],
    };
  }).filter((item) => item.newsIds.length > 0)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

const getCachedPublicSpecialCoverageRecords = unstable_cache(
  fetchPublicSpecialCoverageRecords,
  ["shah-times-public-special-coverage-records-v2"],
  {
    revalidate: PUBLIC_CACHE_SECONDS,
    tags: [PUBLIC_CACHE_TAGS.specialCoverage, PUBLIC_CACHE_TAGS.news, PUBLIC_CACHE_TAGS.site],
  },
);

async function fetchPublicSpecialCoverage(news: PublicNewsItem[]): Promise<PublicSpecialCoverage[]> {
  const records = await getCachedPublicSpecialCoverageRecords();
  const byId = new Map(news.map((item) => [item.id, item]));
  return records.map((item) => ({
    id: item.id,
    title: item.title,
    coverImageUrl: item.coverImageUrl,
    createdAt: item.createdAt,
    news: item.newsIds.map((id) => byId.get(id)).filter((entry): entry is PublicNewsItem => Boolean(entry)),
  })).filter((item) => item.news.length > 0);
}

function countTags(news: PublicNewsItem[]): string[] {
  const counts = new Map<string, number>();
  for (const story of news) {
    for (const tag of story.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag);
}

async function fetchPublicHeaderData(): Promise<PublicHeaderData> {
  const news = await getPublishedNews();
  const [categories, liveNews] = await Promise.all([
    fetchPublicCategories(news),
    getPublicLiveNews(),
  ]);
  return { categories, liveNews, tags: countTags(news) };
}

const getCachedPublicHeaderData = unstable_cache(
  fetchPublicHeaderData,
  ["shah-times-public-header-data-v3"],
  {
    revalidate: PUBLIC_CACHE_SECONDS,
    tags: [PUBLIC_CACHE_TAGS.site, PUBLIC_CACHE_TAGS.news, PUBLIC_CACHE_TAGS.taxonomy],
  },
);

export function getPublicHeaderData(): Promise<PublicHeaderData> {
  return getCachedPublicHeaderData();
}

export type PublicNewsListingData = {
  news: PublicNewsItem[];
  categories: PublicCategory[];
  liveNews: PublicLiveNews[];
  tags: string[];
};

export type PublicSpecialCoverageData = PublicNewsListingData & {
  specialCoverage: PublicSpecialCoverage[];
};

function attachNewsCategorySlugs(news: PublicNewsItem[], categories: PublicCategory[]): PublicNewsItem[] {
  return news.map((story) => {
    const category = categories.find((item) =>
      (story.categoryId && item.id === story.categoryId) ||
      item.name.toLocaleLowerCase("hi-IN") === story.category.toLocaleLowerCase("hi-IN")
    );
    return { ...story, categorySlug: category?.slug || story.categorySlug || slugifyCategory(story.category) };
  });
}

async function fetchPublicNewsListingData(): Promise<PublicNewsListingData> {
  const [news, header] = await Promise.all([getPublishedNews(), getPublicHeaderData()]);
  return {
    news: attachNewsCategorySlugs(news.map(toPublicListingItem), header.categories),
    categories: header.categories,
    liveNews: header.liveNews,
    tags: header.tags,
  };
}

// The aggregate listing may contain thousands of stories. Its Firestore
// batches are cached independently above; caching the full aggregate as one
// unstable_cache value can exceed Next.js's 2 MB item limit.
export function getPublicNewsListingData(): Promise<PublicNewsListingData> {
  return fetchPublicNewsListingData();
}

async function fetchPublicSpecialCoverageData(): Promise<PublicSpecialCoverageData> {
  const listing = await getPublicNewsListingData();
  return {
    ...listing,
    specialCoverage: await fetchPublicSpecialCoverage(listing.news),
  };
}

export function getPublicSpecialCoverageData(): Promise<PublicSpecialCoverageData> {
  return fetchPublicSpecialCoverageData();
}

async function fetchPublicSiteData(): Promise<PublicSiteData> {
  const [news, header, videos, shorts] = await Promise.all([
    getPublishedNews(),
    getPublicHeaderData(),
    getPublicMedia("videos", "video"),
    getPublicMedia("shorts", "short"),
  ]);
  const specialCoverage = (await fetchPublicSpecialCoverage(news)).map((coverage) => ({
    ...coverage,
    news: coverage.news.map(toPublicListingItem),
  }));

  return {
    news: attachNewsCategorySlugs(news.map(toPublicListingItem), header.categories),
    categories: header.categories,
    liveNews: header.liveNews,
    videos,
    shorts,
    specialCoverage,
    tags: header.tags,
  };
}

export function getPublicSiteData(): Promise<PublicSiteData> {
  return fetchPublicSiteData();
}

export function getCategoryStories(news: PublicNewsItem[], category: PublicCategory): PublicNewsItem[] {
  return news.filter((story) =>
    (story.categoryId && story.categoryId === category.id) ||
    story.category.toLocaleLowerCase("hi-IN") === category.name.toLocaleLowerCase("hi-IN")
  ).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function getNewsBySlug(news: PublicNewsItem[], slug: string): PublicNewsItem | null {
  let decoded = slug;
  try { decoded = decodeURIComponent(slug); } catch { /* use the raw route param */ }
  return news.find((story) => story.slug === decoded || story.slug === slug) ?? null;
}
