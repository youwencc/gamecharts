import type { MetadataRoute } from "next";
import { getAllChartsWithPreview, getAllGamesWithBestDeal, getBlogPosts } from "@/lib/queries";
import { STORES, chartHrefFromSlug } from "@/lib/constants";

export const dynamic = "force-static";

type Alt = { languages: Record<string, string> };

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://gamecharts.cc";
  const now = new Date();

  // Each URL carries hreflang alternates: zh-CN at site root, en under /en/.
  const alt = (path: string): Alt => ({
    languages: {
      "zh-CN": `${baseUrl}${path || "/"}`,
      en: `${baseUrl}/en${path || "/"}`,
      "x-default": `${baseUrl}${path || "/"}`,
    },
  });

  const staticPaths = [
    { path: "", priority: 1.0, freq: "daily" as const },
    { path: "/charts", priority: 0.9, freq: "daily" as const },
    { path: "/games", priority: 0.9, freq: "daily" as const },
    { path: "/deals", priority: 0.85, freq: "daily" as const },
    { path: "/deals/today", priority: 0.95, freq: "daily" as const },
    { path: "/blog", priority: 0.8, freq: "weekly" as const },
    { path: "/tools", priority: 0.7, freq: "monthly" as const },
    { path: "/tools/random", priority: 0.75, freq: "weekly" as const },
    { path: "/tools/compare", priority: 0.75, freq: "weekly" as const },
    { path: "/about", priority: 0.5, freq: "monthly" as const },
    { path: "/contact", priority: 0.5, freq: "monthly" as const },
  ];

  const allCharts = getAllChartsWithPreview();
  const allGames = getAllGamesWithBestDeal();
  const allPosts = getBlogPosts();

  const zhEntries: Array<{
    url: string;
    lastModified: Date;
    changeFrequency: (typeof staticPaths)[number]["freq"];
    priority: number;
    alternates: Alt;
  }> = [
    ...staticPaths.map((r) => ({
      url: `${baseUrl}${r.path || "/"}`,
      lastModified: now,
      changeFrequency: r.freq,
      priority: r.priority,
      alternates: alt(r.path),
    })),
    ...STORES.map((s) => ({
      url: `${baseUrl}/deals/${s.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
      alternates: alt(`/deals/${s.slug}`),
    })),
    ...allCharts.map((c) => ({
      url: `${baseUrl}${chartHrefFromSlug(c.slug)}`,
      lastModified: c.updatedAt,
      changeFrequency: "weekly" as const,
      priority: c.slug === "top-100" || c.slug === "new-100" ? 0.95 : 0.85,
      alternates: alt(chartHrefFromSlug(c.slug)),
    })),
    ...allGames.map((g) => ({
      url: `${baseUrl}/games/${g.slug}`,
      lastModified: g.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
      alternates: alt(`/games/${g.slug}`),
    })),
    ...allPosts.map((p) => ({
      url: `${baseUrl}/blog/${p.slug}`,
      lastModified: new Date(`${p.publishedAt}T08:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.75,
      alternates: alt(`/blog/${p.slug}`),
    })),
  ];

  // En mirror entries point at /en/... with the same alternates map.
  const enEntries = zhEntries.map((e) => ({
    ...e,
    url: e.url === `${baseUrl}/` ? `${baseUrl}/en/` : `${baseUrl}/en${e.url.slice(baseUrl.length)}`,
  }));

  return [...zhEntries, ...enEntries];
}
