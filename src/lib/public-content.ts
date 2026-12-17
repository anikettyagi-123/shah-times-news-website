import {
  collection,
  getDocs,
  limit,
  query,
  where,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { getPublicDb } from "@/lib/firebase-public";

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

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function timestampToDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    // Call Timestamp.toDate() on the original object. Extracting the method
    // and invoking it separately loses `this` and can crash inside toMillis().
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

export function slugifyCategory(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("hi-IN")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => typeof item === "string" ? item.trim() : "")
    .filter(Boolean)
    .filter((item, index, all) => all.findIndex((other) => other.toLocaleLowerCase("hi-IN") === item.toLocaleLowerCase("hi-IN")) === index);
}

function isPublished(data: DocumentData): boolean {
  const status = asString(data.status).trim().toLowerCase();
  return ["published", "approved", "live"].includes(status)
    || data.isPublished === true
    || data.published === true;
}

function serializeNews(doc: QueryDocumentSnapshot<DocumentData>): PublicNewsItem {
  const data = doc.data();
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
    id: doc.id,
    title,
    titleHtml: asString(data.titleHtml),
    slug: asString(data.slug, doc.id),
    category,
    categoryId: asString(data.categoryId),
    categorySlug: slugifyCategory(category),
    summary,
    summaryHtml: asString(data.summaryHtml),
    content,
    contentHtml,
    tags: normalizeTags(data.tags),
    tagIds: normalizeTags(data.tagIds),
    imageUrl: asString(data.imageUrl),
    location: asString(data.location),
    reporterName: asString(data.reporterName) || asString(reporterProfile?.name) || asString(data.authorName),
    reporterProfile,
    authorName: asString(data.authorName),
    status: asString(data.status, "published"),
    viewCount: Number.isSafeInteger(data.viewCount) && data.viewCount >= 0 ? data.viewCount : 0,
    createdAt,
    publishedAt,
    updatedAt: isoDate(data.updatedAt) || createdAt,
    readTime: estimateReadTime(content, contentHtml),
    seo: data.seo && typeof data.seo === "object" ? data.seo as Record<string, string> : {},
  };
}

async function safeQuery(q: Query<DocumentData>, label: string): Promise<QueryDocumentSnapshot<DocumentData>[]> {
  try {
    const result = await getDocs(q);
    return [...result.docs];
  } catch (error) {
    // One legacy/optional public rule may deny a query. Other published
    // status queries still load the articles that the public rules allow.
    console.warn(`Public ${label} query was unavailable. Check Firestore read rules.`, error);
    return [];
  }
}

export async function getPublishedNews(): Promise<PublicNewsItem[]> {
  const db = getPublicDb();
  const ref = collection(db, "news");
  const statusQueries = ["published", "approved", "live"].map((status) =>
    safeQuery(query(ref, where("status", "==", status), limit(500)), `news:${status}`)
  );
  const legacyQueries = [
    safeQuery(query(ref, where("isPublished", "==", true), limit(500)), "news:isPublished"),
    safeQuery(query(ref, where("published", "==", true), limit(500)), "news:published"),
  ];

  const snapshots = await Promise.all([...statusQueries, ...legacyQueries]);
  const byId = new Map<string, QueryDocumentSnapshot<DocumentData>>();
  snapshots.flat().forEach((doc) => {
    if (isPublished(doc.data())) byId.set(doc.id, doc);
  });

  return [...byId.values()]
    .map(serializeNews)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export async function getPublicCategories(news?: PublicNewsItem[]): Promise<PublicCategory[]> {
  const db = getPublicDb();
  let documents: QueryDocumentSnapshot<DocumentData>[] = [];
  try {
    const snapshot = await getDocs(query(collection(db, "categories"), where("active", "==", true), limit(300)));
    documents = [...snapshot.docs];
  } catch (error) {
    console.warn("Public categories could not be loaded. Check Firestore read rules.", error);
  }

  const categories: PublicCategory[] = documents
    .map((doc) => {
      const data = doc.data();
      const name = asString(data.name).trim();
      return {
        id: doc.id,
        name,
        slug: slugifyCategory(name) || doc.id,
        active: data.active !== false && data.status !== "inactive",
      };
    })
    .filter((item) => item.name && item.active);

  // Older articles can reference a category whose document is no longer
  // available to a public reader. Derive a fallback only when needed.
  const byName = new Map(categories.map((item) => [item.name.toLocaleLowerCase("hi-IN"), item]));
  for (const story of news ?? []) {
    const key = story.category.toLocaleLowerCase("hi-IN");
    if (!byName.has(key) && story.category) {
      const fallback: PublicCategory = {
        id: story.categoryId || slugifyCategory(story.category),
        name: story.category,
        slug: slugifyCategory(story.category),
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

function serializeLive(doc: QueryDocumentSnapshot<DocumentData>): PublicLiveNews {
  const data = doc.data();
  return { id: doc.id, text: asString(data.text), createdAt: isoDate(data.createdAt) };
}

async function getActiveLiveNews(): Promise<PublicLiveNews[]> {
  const db = getPublicDb();
  const docs = await safeQuery(query(collection(db, "liveNews"), where("active", "==", true), limit(200)), "liveNews");
  return docs.map(serializeLive).filter((item) => item.text)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

async function getPublicMedia(name: "videos" | "shorts", kind: "video" | "short"): Promise<PublicMediaItem[]> {
  const db = getPublicDb();
  const docs = await safeQuery(query(collection(db, name), where("status", "==", "published"), limit(200)), name);
  return docs.map((doc) => {
    const data = doc.data();
    const videoId = asString(data.youtubeVideoId);
    return {
      id: doc.id,
      title: asString(data.title, kind === "short" ? "शाह टाइम्स शॉर्ट्स" : "शाह टाइम्स वीडियो"),
      kind,
      youtubeUrl: asString(data.youtubeUrl) || (videoId
        ? `https://www.youtube.com/${kind === "short" ? "shorts" : "watch?v="}${videoId}`
        : ""),
      youtubeVideoId: videoId,
      thumbnailUrl: asString(data.thumbnailUrl) || (videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : ""),
      createdAt: isoDate(data.createdAt),
    };
  }).filter((item) => item.youtubeUrl)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

async function getPublicSpecialCoverage(news: PublicNewsItem[]): Promise<PublicSpecialCoverage[]> {
  const db = getPublicDb();
  const docs = await safeQuery(query(collection(db, "specialCoverage"), where("active", "==", true), limit(100)), "specialCoverage");
  const byId = new Map(news.map((item) => [item.id, item]));
  return docs.map((doc) => {
    const data = doc.data();
    const newsIds = Array.isArray(data.newsIds) ? data.newsIds.filter((id): id is string => typeof id === "string") : [];
    return {
      id: doc.id,
      title: asString(data.title, "विशेष कवरेज"),
      coverImageUrl: asString(data.coverImageUrl),
      createdAt: isoDate(data.createdAt),
      news: newsIds.map((id) => byId.get(id)).filter((item): item is PublicNewsItem => Boolean(item)),
    };
  }).filter((item) => item.news.length > 0)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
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


/** Tags with these editorial roles are shown in their own homepage sections,
 * not repeated in the general topic-navigation strip. */
export function isEditorialReservedTag(tag: string): boolean {
  const value = tag.normalize("NFKC").replace(/[\s\p{P}\p{S}]+/gu, "").toLocaleLowerCase("hi-IN");
  return /ताज़ाख़?बर|ताजाख़?बर|मुख्यख़?बर|मुख्यसमाचार/.test(value);
}

export function isMainHeadlineTag(tag: string): boolean {
  const value = tag.normalize("NFKC").replace(/[\s\p{P}\p{S}]+/gu, "").toLocaleLowerCase("hi-IN");
  return /मुख्यख़?बर|मुख्यसमाचार/.test(value);
}

export function normalizeRouteSlug(value: string): string {
  let decoded = value;
  // Next route params are normally decoded already; tolerate URLs that were
  // encoded more than once by older links without throwing on malformed input.
  for (let index = 0; index < 2; index += 1) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }
  return slugifyCategory(decoded);
}

export function resolveTagName(tags: string[], routeSlug: string): string | null {
  const target = normalizeRouteSlug(routeSlug);
  return tags.find((tag) => normalizeRouteSlug(tag) === target) ?? null;
}

export function tagHref(tag: string): string {
  return `/tag/${encodeURIComponent(slugifyCategory(tag))}`;
}

export function getTagStories(news: PublicNewsItem[], tag: string): PublicNewsItem[] {
  const key = slugifyCategory(tag);
  return news
    .filter((story) => story.tags.some((item) => slugifyCategory(item) === key))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function attachCategorySlugs(news: PublicNewsItem[], categories: PublicCategory[]): PublicNewsItem[] {
  return news.map((story) => {
    const category = categories.find((item) =>
      (story.categoryId && item.id === story.categoryId) ||
      item.name.toLocaleLowerCase("hi-IN") === story.category.toLocaleLowerCase("hi-IN")
    );
    return { ...story, categorySlug: category?.slug || slugifyCategory(story.category) };
  });
}

export async function getPublicSiteData(): Promise<PublicSiteData> {
  const news = await getPublishedNews();
  const [rawCategories, liveNews, videos, shorts] = await Promise.all([
    getPublicCategories(news),
    getActiveLiveNews(),
    getPublicMedia("videos", "video"),
    getPublicMedia("shorts", "short"),
  ]);
  const categories = rawCategories.filter((category) => news.some((story) =>
    (story.categoryId && story.categoryId === category.id) ||
    story.category.toLocaleLowerCase("hi-IN") === category.name.toLocaleLowerCase("hi-IN")
  ));
  const newsWithCategories = attachCategorySlugs(news, categories);
  const specialCoverage = await getPublicSpecialCoverage(newsWithCategories);

  return {
    news: newsWithCategories,
    categories,
    liveNews,
    videos,
    shorts,
    specialCoverage,
    tags: countTags(newsWithCategories),
  };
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

export function formatHindiDate(dateString: string): string {
  if (!dateString) return "तिथि उपलब्ध नहीं";
  return new Intl.DateTimeFormat("hi-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(dateString));
}
