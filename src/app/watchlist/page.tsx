import React from "react";
import type { Metadata } from "next";
import { getServerLocale } from "@/lib/i18n-server";
import { getAllGamesWithBestDeal } from "@/lib/queries";
import { WatchlistClient } from "@/components/WatchlistClient";

export const metadata: Metadata = {
  title: "我的心愿单 | My Watchlist",
  description: "管理关注游戏与史低目标价提醒。",
  robots: { index: false, follow: false },
};

export default async function WatchlistPage() {
  const [locale, allGames] = await Promise.all([
    getServerLocale(),
    getAllGamesWithBestDeal(),
  ]);
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "My Watchlist" : "我的心愿单"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? "Track upcoming launches and backlog staples. Set custom target prices to highlight active matches immediately."
            : "收藏关注中的新游或等待补票的神作，为每款游戏单独设置心理目标价，跌破目标立即高亮提醒。"}
        </p>
      </div>
      <WatchlistClient allGames={allGames} />
    </div>
  );
}
