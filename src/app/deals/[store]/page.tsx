import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDealsWithGames } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import { STORES } from "@/lib/constants";

export function generateStaticParams() {
  return STORES.map((s) => ({ store: s.slug }));
}
import { STORE_DESC_EN } from "@/lib/i18n";
import { DealsTableClient } from "@/components/DealsTableClient";
import { ChevronRight } from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ store: string }>;
}): Promise<Metadata> {
  const { store } = await params;
  const info = STORES.find((s) => s.slug === store);
  if (!info) return { title: "Store Not Found" };
  return {
    title: `${info.name} 史低折扣与最低价 | Deals & All-Time Lows`,
    description: `${info.desc} 追踪 ${info.name} 全部收录游戏的实时价格与历史最低价。`,
    keywords: [`${info.name} 史低`, `${info.name} 折扣`, `${info.name} 低价`, "游戏史低比价"],
    alternates: { canonical: `/deals/${store}` },
  };
}

export default async function StoreDealsPage({
  params,
}: {
  params: Promise<{ store: string }>;
}) {
  const { store } = await params;
  const info = STORES.find((s) => s.slug === store);
  if (!info) notFound();

  const [locale, storeDeals] = await Promise.all([
    getServerLocale(),
    getDealsWithGames({ store, sort: "discount" }),
  ]);
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-indigo-600">{isEn ? "Home" : "首页"}</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <Link href="/deals/today" className="hover:text-indigo-600">{isEn ? "Deals" : "今日史低"}</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="font-medium text-slate-800">{info.name}</span>
      </nav>

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`rounded-lg px-3 py-1 text-xs font-extrabold ${info.badgeClass}`}>
            {info.name}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {isEn ? STORE_DESC_EN[info.slug]?.drm ?? info.drm : info.drm}
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
          {isEn ? `${info.name} Deals & Historical Lows` : `${info.name} 特惠与史低报价`}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEn ? STORE_DESC_EN[info.slug]?.desc ?? info.desc : info.desc}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/deals/today" className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
            {isEn ? "All Stores" : "全部商店"}
          </Link>
          {STORES.map((s) => (
            <Link
              key={s.slug}
              href={`/deals/${s.slug}`}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                s.slug === store
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {s.name}
            </Link>
          ))}
        </div>
      </div>

      <DealsTableClient initialDeals={storeDeals} lockedStore={store} />
    </div>
  );
}
