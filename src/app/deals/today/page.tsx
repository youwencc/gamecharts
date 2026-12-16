import React from "react";
import type { Metadata } from "next";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import { getDealsWithGames } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import { DATA_SNAPSHOT_DATE } from "@/lib/constants";
import { DealsTableClient } from "@/components/DealsTableClient";
import { Calendar, Flame, MousePointerClick, Percent, Tag } from "lucide-react";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: "Today's All-Time Lows",
        description: "Games hitting new all-time lows today, updated daily with 30-day price context.",
        alternates: {
          canonical: canonicalPath("/deals/today"),
          languages: languageAlternates("/deals/today"),
        },
      }
    : {
        title: "今日史低",
        description: "今日刷新历史最低价的游戏清单：与近 30 天价格对照，每天更新。",
        alternates: {
          canonical: canonicalPath("/deals/today"),
          languages: languageAlternates("/deals/today"),
        },
      };
})();

export default async function TodayDealsPage() {
  const [locale, allDeals] = await Promise.all([
    getServerLocale(),
    getDealsWithGames({ sort: "discount" }),
  ]);
  const isEn = locale === "en";
  const atlDeals = allDeals.filter((d) => d.isHistoricalLow);
  const maxDiscount = Math.max(0, ...atlDeals.map((d) => d.discountPct));
  const avgDiscount = atlDeals.length
    ? Math.round(atlDeals.reduce((s, d) => s + d.discountPct, 0) / atlDeals.length)
    : 0;
  const totalClicks = allDeals.reduce((s, d) => s + d.clickCount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 font-bold text-white">
            <Flame className="h-3 w-3" />
            {isEn ? "Updated Daily" : "每日自动更新"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600 tabular-nums">
            <Calendar className="h-3 w-3 text-slate-400" />
            {isEn ? `Verified ${DATA_SNAPSHOT_DATE}` : `价格核验日期：${DATA_SNAPSHOT_DATE}`}
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "Today's All-Time Low Game Deals" : "今日史低游戏优惠榜"}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          {isEn
            ? "Cross-checked against historical pricing via IsThereAnyDeal across 6 authorized stores. Filtered to verified all-time lows by default."
            : "比对 IsThereAnyDeal 与 6 大主流正版渠道历史价格曲线，默认优先展示低于或等于历史绝对最低价的「真史低」神作。"}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 tabular-nums">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Tag className="h-3.5 w-3.5 text-rose-600" />
              {isEn ? "Verified Lows" : "今日真史低条目"}
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">{atlDeals.length}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 tabular-nums">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Percent className="h-3.5 w-3.5 text-emerald-600" />
              {isEn ? "Deepest Cut" : "最高折扣力度"}
            </div>
            <div className="mt-1 text-2xl font-extrabold text-rose-600">-{maxDiscount}%</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 tabular-nums">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              {isEn ? "Average Cut" : "史低平均折扣"}
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">-{avgDiscount}%</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 tabular-nums">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <MousePointerClick className="h-3.5 w-3.5 text-indigo-600" />
              {isEn ? "Outbound Clicks" : "累计比价直达"}
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">
              {totalClicks.toLocaleString(isEn ? "en-US" : "zh-CN")}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <DealsTableClient initialDeals={allDeals} />
      </div>
    </div>
  );
}
