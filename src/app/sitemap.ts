import type { MetadataRoute } from "next";
import { getAllChartsWithPreview, getAllGamesWithBestDeal, getBlogPosts } from "@/lib/queries";
import { STORES, chartHrefFromSlug } from "@/lib/constants";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://gamecharts.cc";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/charts`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/games`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/deals`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${baseUrl}/deals/today`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/tools`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/tools/random`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${baseUrl}/tools/compare`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const storeRoutes: MetadataRoute.Sitemap = STORES.map((s) => ({
    url: `${baseUrl}/deals/${s.slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const allCharts = getAllChartsWithPreview();
  const allGames = getAllGamesWithBestDeal();
  const allPosts = getBlogPosts();

  return [
    ...staticRoutes,
    ...storeRoutes,
    ...allCharts.map((c) => ({
      url: `${baseUrl}${chartHrefFromSlug(c.slug)}`,
      lastModified: c.updatedAt,
      changeFrequency: "weekly" as const,
      priority: c.slug === "top-100" || c.slug === "new-100" ? 0.95 : 0.85,
    })),
    ...allGames.map((g) => ({
      url: `${baseUrl}/games/${g.slug}`,
      lastModified: g.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...allPosts.map((p) => ({
      url: `${baseUrl}/blog/${p.slug}`,
      lastModified: new Date(`${p.publishedAt}T08:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ];
}
