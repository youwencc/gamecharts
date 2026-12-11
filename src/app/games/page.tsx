import React from "react";
import { canonicalPath } from "@/lib/canonical";
import type { Metadata } from "next";
import { getAllGamesWithBestDeal } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import { GameCatalogClient } from "@/components/GameCatalogClient";

export const metadata: Metadata = {
  alternates: { canonical: canonicalPath("/games") },
  title: "全球游戏库 | Games Library",
  description:
    "检索全部收录的 PC、PS5、Xbox 与 Switch 2 高分游戏，支持按类型、平台、发售年份、近 90 天新游与历史最低价多维筛选。",
};

export default async function GamesIndexPage() {
  const [locale, allGames] = await Promise.all([
    getServerLocale(),
    getAllGamesWithBestDeal(),
  ]);
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "Global Games Library" : "全球游戏库"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? "Every indexed title includes aggregated critic & player ratings, full chart rank history, and multi-store all-time low comparison."
            : "每款条目均附中文介绍、多源聚合评分、站内全榜单排位历史与跨商店史低比价。"}
        </p>
      </div>

      <GameCatalogClient
        initialGames={allGames}
        initialQuery=""
        initialGenre="all"
        initialPlatform="all"
      />
    </div>
  );
}
