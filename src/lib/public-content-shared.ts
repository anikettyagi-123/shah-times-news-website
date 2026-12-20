export function slugifyCategory(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("hi-IN")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** Tags reserved for dedicated editorial sections are not repeated in navigation. */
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

export type TagStoryLike = {
  tags: string[];
  publishedAt: string;
};

export function getTagStories<T extends TagStoryLike>(news: T[], tag: string): T[] {
  const key = slugifyCategory(tag);
  return news
    .filter((story) => story.tags.some((item) => slugifyCategory(item) === key))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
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
