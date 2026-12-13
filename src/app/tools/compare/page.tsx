import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import type { Metadata } from "next";
import { getAllGamesWithBestDeal } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import { CompareToolClient } from "@/components/CompareToolClient";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: "Compare Games",
        description: "Side-by-side comparison of two games: rating radar, platforms, release dates and current all-time lows.",
        alternates: {
          canonical: canonicalPath("/tools/compare"),
          languages: languageAlternates("/tools/compare"),
        },
      }
    : {
        title: "游戏对比",
        description: "两款游戏并排对比：评分雷达、平台、发售日期与当前史低价格。",
        alternates: {
          canonical: canonicalPath("/tools/compare"),
          languages: languageAlternates("/tools/compare"),
        },
      };
})();

export default async function CompareToolPage() {
  const [locale, allGames] = await Promise.all([
    getServerLocale(),
    getAllGamesWithBestDeal(),
  ]);
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          {isEn ? "Head-to-Head Breakdown" : "理性剁手 · 数据横向 PK"}
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "Compare Two Games (A vs B)" : "两游戏对比（A vs B 值不值）"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? "Live multi-source scores, Steam CCU, and lowest-price offers with shareable comparison URLs."
            : "实时拉取多源评分、在线人数与最新最低价，支持 URL 分享给朋友参考。"}
        </p>
      </div>

      <CompareToolClient allGames={allGames} initialSlugA={null} initialSlugB={null} />
    </div>
  );
}