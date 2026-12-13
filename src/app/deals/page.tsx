import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import type { Metadata } from "next";
import Link from "next/link";
import { getDealsWithGames } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import { STORES } from "@/lib/constants";
import { STORE_DESC_EN } from "@/lib/i18n";
import { DealsTableClient } from "@/components/DealsTableClient";
import { Flame } from "lucide-react";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: "Game Deals Hub — All-Time Lows",
        description: "Daily all-time-low tracker for Steam, Fanatical, CDKeys, Humble Bundle, Green Man Gaming and Epic Games.",
        alternates: {
          canonical: canonicalPath("/deals"),
          languages: languageAlternates("/deals"),
        },
      }
    : {
        title: "游戏史低优惠中心",
        description: "每日追踪 Steam、Fanatical、CDKeys、Humble Bundle、Green Man Gaming 与 Epic Games 正版历史最低价。",
        alternates: {
          canonical: canonicalPath("/deals"),
          languages: languageAlternates("/deals"),
        },
      };
})();

export default async function DealsHubPage() {
  const [locale, allDeals] = await Promise.all([
    getServerLocale(),
    getDealsWithGames({ sort: "discount" }),
  ]);
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {isEn ? "Multi-Store Deals Hub" : "多商店优惠中心"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isEn
              ? "Compare live discounts across 6 major authorized digital storefronts."
              : "聚合 6 大主流正版数字商店报价，快速筛选真史低与高性价比折上折。"}
          </p>
        </div>
        <Link
          href="/deals/today"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 w-fit"
        >
          <Flame className="h-3.5 w-3.5" />
          {isEn ? "Today's All-Time Lows →" : "进入今日史低专榜 →"}
        </Link>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STORES.map((store) => {
          const storeDeals = allDeals.filter((d) => d.storeSlug === store.slug);
          const atlCount = storeDeals.filter((d) => d.isHistoricalLow).length;
          return (
            <Link
              key={store.slug}
              href={`/deals/${store.slug}`}
              className="group rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-indigo-200 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${store.badgeClass}`}>
                  {store.name}
                </span>
                <span className="text-xs font-semibold text-rose-600 tabular-nums">
                  {isEn
                    ? `${atlCount} lows · ${storeDeals.length} offers`
                    : `${atlCount} 款史低 · ${storeDeals.length} 报价`}
                </span>
              </div>
              <p className="mt-2.5 text-xs leading-5 text-slate-600">
                {isEn ? STORE_DESC_EN[store.slug]?.desc ?? store.desc : store.desc}
              </p>
            </Link>
          );
        })}
      </div>

      <DealsTableClient initialDeals={allDeals} />
    </div>
  );
}
