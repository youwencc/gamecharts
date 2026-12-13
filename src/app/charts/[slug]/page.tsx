import React from "react";
import { canonicalPath } from "@/lib/canonical";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllChartsWithPreview, getChartBySlug } from "@/lib/queries";
import { buildChartItemListJsonLd } from "@/lib/schema-org";
import { ChartView } from "@/components/ChartView";

export function generateStaticParams() {
  return getAllChartsWithPreview().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getChartBySlug(slug);
  if (!data) return { title: "榜单未找到" };
  return {
    title: data.chart.titleZh,
    description: `${data.chart.subtitleZh} ${data.chart.geoQuoteZh}`,
    keywords: [data.chart.titleZh, "游戏排行榜", "Top 100", "新游排行榜", "2026 游戏排名"],
    alternates: { canonical: canonicalPath(`/charts/${slug}`) },
  };
}

export default async function DynamicChartPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, allCharts] = await Promise.all([
    getChartBySlug(slug),
    getAllChartsWithPreview(),
  ]);
  if (!data) notFound();

  const related = allCharts
    .filter((c) => c.slug !== slug && (c.category === "flagship" || c.category === "year"))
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
        isNew100={slug === "new-100" || slug === "latest-90"}
        isSteamChart={slug === "steam"}
        isUpcomingChart={slug === "upcoming"}
      />
    </>
  );
}
