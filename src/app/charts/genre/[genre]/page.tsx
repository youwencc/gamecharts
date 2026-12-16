import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllChartsWithPreview, getChartBySlug } from "@/lib/queries";
import { buildChartItemListJsonLd } from "@/lib/schema-org";
import { ChartView } from "@/components/ChartView";

export function generateStaticParams() {
  return getAllChartsWithPreview().map((c) => ({ genre: c.slug.replace("genre-", "") }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ genre: string }>;
}): Promise<Metadata> {
  const { genre } = await params;
  const data = await getChartBySlug(`genre-${genre}`);
  if (!data) return { title: "类型榜单未找到" };
  return {
    title: data.chart.titleZh,
    description: `${data.chart.subtitleZh} ${data.chart.geoQuoteZh}`,
    keywords: [data.chart.titleZh, `${genre} 游戏`, `${genre} 游戏推荐`, "游戏排行榜"],
    alternates: { canonical: `/charts/genre/${genre}` },
  };
}

export default async function GenreChartPage({
  params,
}: {
  params: Promise<{ genre: string }>;
}) {
  const { genre } = await params;
  const slug = `genre-${genre}`;
  const [data, allCharts] = await Promise.all([
    getChartBySlug(slug),
    getAllChartsWithPreview(),
  ]);
  if (!data) notFound();

  const related = allCharts
    .filter((c) => c.slug !== slug && c.category === "genre")
    .slice(0, 6);

  const jsonLd = buildChartItemListJsonLd(data.chart, data.entries);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ChartView chart={data.chart} entries={data.entries} relatedCharts={related} />
    </>
  );
}
