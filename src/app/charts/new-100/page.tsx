import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllChartsWithPreview, getChartBySlug } from "@/lib/queries";
import { buildChartItemListJsonLd } from "@/lib/schema-org";
import { ChartView } from "@/components/ChartView";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getChartBySlug("new-100");
  return {
    title: "新游排行榜 100（本月 · 90 天新游）| Top 100 · 周更档",
    description:
      data?.chart.geoQuoteZh ||
      "发售 90 天的新游戏按「RAWG 评分 × 60% + 首月热度增量 × 40%」综合排序，每周一重建，追踪 2026 新游黑马爬升轨迹与史低价格。",
    keywords: ["本月新游推荐", "2026 新游排行", "新出的游戏哪个好玩", "新游排行榜 100"],
  };
}

export default async function New100ChartPage() {
  const [data, allCharts] = await Promise.all([
    getChartBySlug("new-100"),
    getAllChartsWithPreview(),
  ]);
  if (!data) notFound();

  const related = allCharts
    .filter((c) => ["top-100", "new", "steam", "upcoming", "2026"].includes(c.slug))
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
      />
    </>
  );
}
