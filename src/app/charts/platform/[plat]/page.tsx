import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllChartsWithPreview, getChartBySlug } from "@/lib/queries";
import { buildChartItemListJsonLd } from "@/lib/schema-org";
import { ChartView } from "@/components/ChartView";

export function generateStaticParams() {
  return getAllChartsWithPreview().map((c) => ({ plat: c.slug.replace("platform-", "") }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ plat: string }>;
}): Promise<Metadata> {
  const { plat } = await params;
  const data = await getChartBySlug(`platform-${plat}`);
  if (!data) return { title: "平台榜单未找到" };
  return {
    title: data.chart.titleZh,
    description: `${data.chart.subtitleZh} ${data.chart.geoQuoteZh}`,
    keywords: [data.chart.titleZh, `${plat} 游戏`, `${plat} 必玩`, "游戏排行榜"],
    alternates: { canonical: `/charts/platform/${plat}` },
  };
}

export default async function PlatformChartPage({
  params,
}: {
  params: Promise<{ plat: string }>;
}) {
  const { plat } = await params;
  const slug = `platform-${plat}`;
  const [data, allCharts] = await Promise.all([
    getChartBySlug(slug),
    getAllChartsWithPreview(),
  ]);
  if (!data) notFound();

  const related = allCharts
    .filter((c) => c.slug !== slug && (c.category === "platform" || c.slug === "top-100" || c.slug === "new-100"))
    .slice(0, 5);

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
