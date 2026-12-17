import type { MetadataRoute } from "next";
import { getPublicSiteData, slugifyCategory } from "@/lib/public-content";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: new Date(), changeFrequency: "hourly", priority: 1 },
    { url: `${siteUrl}/latest`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.8 },
    { url: `${siteUrl}/main-news`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.72 },
    { url: `${siteUrl}/special-coverage`, lastModified: new Date(), changeFrequency: "daily", priority: 0.65 },
    { url: `${siteUrl}/epaper`, lastModified: new Date(), changeFrequency: "daily", priority: 0.75 },
    { url: `${siteUrl}/videos`, lastModified: new Date(), changeFrequency: "daily", priority: 0.6 },
    { url: `${siteUrl}/shorts`, lastModified: new Date(), changeFrequency: "daily", priority: 0.6 },
  ];

  try {
    const data = await getPublicSiteData();
    const categories: MetadataRoute.Sitemap = data.categories.map((category) => ({
      url: `${siteUrl}/category/${encodeURIComponent(category.slug)}`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.7,
    }));
    const uniqueTags = [...new Set(data.news.flatMap((story) => story.tags))];
    const tags: MetadataRoute.Sitemap = uniqueTags.map((tag) => ({
      url: `${siteUrl}/tag/${encodeURIComponent(slugifyCategory(tag))}`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.55,
    }));
    const articles: MetadataRoute.Sitemap = data.news.map((story) => ({
      url: `${siteUrl}/news/${encodeURIComponent(story.slug)}`,
      lastModified: new Date(story.updatedAt || story.publishedAt),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    const coverage: MetadataRoute.Sitemap = data.specialCoverage.map((item) => ({
      url: `${siteUrl}/special-coverage/${encodeURIComponent(item.id)}`,
      lastModified: new Date(item.createdAt || Date.now()),
      changeFrequency: "weekly",
      priority: 0.6,
    }));
    return [...home, ...categories, ...tags, ...articles, ...coverage];
  } catch (error) {
    console.error("Dynamic sitemap could not read Firebase content:", error);
    return home;
  }
}
