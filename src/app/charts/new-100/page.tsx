import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllChartsWithPreview, getChartBySlug } from "@/lib/queries";
import { buildChartItemListJsonLd } from "@/lib/schema-org";
import { ChartView } from "@/components/ChartView";
import { canonicalPath } from "@/lib/canonical";

export async function generateMetadata(): Promise<Metadata> {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  if (isEn) {
    return {
      title: "New Releases Top 100 (Rolling 12 Months) | gamecharts",
      description:
        "Games released within the past 365 days, weighted 60% RAWG rating + 40% 30-day momentum, rebuilt weekly. Slice the chart with the release-window filter (30/90/180/270 days) to track this quarter's breakout hits.",
      keywords: ["new game releases 2026", "new game top 100", "best new games", "new releases chart"],
      alternates: { canonical: canonicalPath("/charts/new-100") },
    };
  }
  const data = await getChartBySlug("new-100");
  return {
    title: "新游排行榜 100（近一年 · 周更）| Top 100 · 新游黑马榜",
    description:
      "近一年发售的新游戏按「RAWG 评分 × 60% + 30 天热度增量 × 40%」综合排序，每周一重建；支持按近 30/90/180/270 天筛选，追踪 2026 新游黑马爬升轨迹与史低价格。",
    keywords: ["本月新游推荐", "2026 新游排行", "新出的游戏哪个好玩", "新游排行榜 100"],
    alternates: { canonical: canonicalPath("/charts/new-100") },
  };
}

export default async function New100ChartPage() {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  const [data, allCharts] = await Promise.all([
    getChartBySlug("new-100"),
    getAllChartsWithPreview(),
  ]);
  if (!data) notFound();

  const related = allCharts
    .filter((c) => ["top-100", "latest-90", "new", "steam", "upcoming"].includes(c.slug))
    .slice(0, 5);

  const jsonLd = buildChartItemListJsonLd(data.chart, data.entries);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ChartView
        chart={data.chart}
        entries={data.entries}
        relatedCharts={related}
        isNew100
        chartHeadingOverride={
          isEn
            ? { title: "New Releases Top 100 (Past 12 Months)", subtitle: "Rolling 365-day window · weekly rebuild · filter by release window" }
            : { title: "新游排行榜 100（近一年黑马榜）", subtitle: "近 365 天发售 · 每周一重建 · 支持按发售时间筛选" }
        }
      />
    </>
  );
}
