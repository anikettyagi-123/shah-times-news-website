import type { MetadataRoute } from "next";
import { getPublicSiteData } from "@/lib/public-content";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home: MetadataRoute.Sitemap = [{
    url: siteUrl,
    lastModified: new Date(),
    changeFrequency: "hourly",
    priority: 1,
  }];

  try {
    const data = await getPublicSiteData();
    const categories: MetadataRoute.Sitemap = data.categories.map((category) => ({
      url: `${siteUrl}/category/${encodeURIComponent(category.slug)}`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.7,
    }));
    const articles: MetadataRoute.Sitemap = data.news.map((story) => ({
      url: `${siteUrl}/news/${encodeURIComponent(story.slug)}`,
      lastModified: new Date(story.updatedAt || story.publishedAt),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    const coverage: MetadataRoute.Sitemap = data.specialCoverage.map((item) => ({
      url: `${siteUrl}/special-coverage/${item.id}`,
      lastModified: new Date(item.createdAt || Date.now()),
      changeFrequency: "weekly",
      priority: 0.6,
    }));
    return [...home, ...categories, ...articles, ...coverage];
  } catch (error) {
    console.error("Dynamic sitemap could not read Firebase content:", error);
    return home;
  }
}
