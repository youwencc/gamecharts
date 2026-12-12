"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { DealWithGame } from "@/lib/queries";
import { GENRES, STORES, getScoreBadgeClasses, getStoreInfo } from "@/lib/constants";
import {
  formatPriceLoc,
  gameGenresLoc,
  gameTitleLoc,
  genreShortLoc,
  regionNoteLoc,
} from "@/lib/i18n";
import { useApp } from "./AppProvider";
import { WatchlistButton } from "./WatchlistButton";
import { ExternalLink, Flame, Search, Tag } from "lucide-react";

interface DealsTableClientProps {
  initialDeals: DealWithGame[];
  lockedStore?: string;
}

export function DealsTableClient({ initialDeals, lockedStore }: DealsTableClientProps) {
  const { locale } = useApp();
  const isEn = locale === "en";

  const [search, setSearch] = useState("");
  const [store, setStore] = useState(lockedStore ?? "all");
  const [genre, setGenre] = useState("all");
  const [maxPrice, setMaxPrice] = useState(500);
  const [atlOnly, setAtlOnly] = useState(!lockedStore);
  const [sortBy, setSortBy] = useState<"discount" | "price" | "rating" | "popular">("discount");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = initialDeals.filter((d) => {
      if (q) {
        const hit =
          d.game.titleZh.toLowerCase().includes(q) ||
          d.game.titleEn.toLowerCase().includes(q) ||
          d.storeName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (store !== "all" && d.storeSlug !== store) return false;
      if (genre !== "all" && !d.game.genresJson.includes(genre)) return false;
      if (d.currentPrice > maxPrice) return false;
      if (atlOnly && !d.isHistoricalLow) return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === "price") return a.currentPrice - b.currentPrice;
      if (sortBy === "rating") return b.game.metacritic - a.game.metacritic;
      if (sortBy === "popular") return b.clickCount - a.clickCount;
      return (
        (b.isHistoricalLow ? 1 : 0) - (a.isHistoricalLow ? 1 : 0) ||
        b.discountPct - a.discountPct ||
        b.game.metacritic - a.game.metacritic
      );
    });
    return list;
  }, [atlOnly, genre, initialDeals, maxPrice, search, sortBy, store]);

  return (
    <div className="space-y-4">
      {!lockedStore && (
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setStore("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              store === "all"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {isEn ? "All Stores" : "全部商店"}
          </button>
          {STORES.map((s) => (
            <Link
              key={s.slug}
              href={`/deals/${s.slug}`}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap transition hover:border-indigo-300 hover:text-indigo-700"
            >
              {s.name}
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isEn ? "Search discounted game..." : "搜折扣游戏名..."}
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            aria-label={isEn ? "Genre" : "类型筛选"}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="all">{isEn ? "All Genres" : "全部类型"}</option>
            {GENRES.map((g) => (
              <option key={g.slug} value={g.slug}>{genreShortLoc(g.slug, g.short, locale)}</option>
            ))}
          </select>

          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 tabular-nums">
            <span>{isEn ? `Max ¥${maxPrice}` : `预算 ≤ ¥${maxPrice}`}</span>
            <input
              type="range"
              min={30}
              max={500}
              step={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-20 accent-rose-600"
            />
          </label>

          <button
            type="button"
            onClick={() => setAtlOnly((v) => !v)}
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
              atlOnly
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Tag className="h-3 w-3" />
            {isEn ? "All-Time Low" : "仅看史低"}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 tabular-nums">
            {filtered.length} {isEn ? "offers" : "条报价"}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={isEn ? "Sort by" : "排序方式"}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="discount">{isEn ? "Biggest Discount" : "折扣力度最大"}</option>
            <option value="price">{isEn ? "Lowest Price" : "现价从低到高"}</option>
            <option value="rating">{isEn ? "Highest Rated" : "游戏评分最高"}</option>
            <option value="popular">{isEn ? "Most Clicked" : "玩家点击最热"}</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pl-4 pr-3">{isEn ? "Game" : "游戏"}</th>
                <th className="w-20 px-2 py-3 text-center">{isEn ? "Score" : "评分"}</th>
                <th className="w-24 px-3 py-3 text-right">{isEn ? "Regular" : "原价"}</th>
                <th className="w-24 px-3 py-3 text-right">{isEn ? "Now" : "现价"}</th>
                <th className="w-24 px-3 py-3 text-center">{isEn ? "Cut" : "折扣"}</th>
                <th className="w-28 px-3 py-3 text-center">{isEn ? "Status" : "史低状态"}</th>
                <th className="w-36 px-3 py-3">{isEn ? "Store / Region" : "商店 / 区服"}</th>
                <th className="w-40 py-3 pl-2 pr-4 text-right">{isEn ? "Buy" : "直达购买"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-500">
                    {isEn
                      ? "No offers match these filters. Try increasing your budget or toggling All-Time Low off."
                      : "当前筛选暂无优惠报价，试试调高预算上限或关闭「仅看史低」。"}
                  </td>
                </tr>
              ) : (
                filtered.map((deal) => {
                  const storeInfo = getStoreInfo(deal.storeSlug);
                  const title = gameTitleLoc(deal.game, locale);
                  return (
                    <tr key={deal.id} className="transition-colors hover:bg-rose-50/25">
                      <td className="py-3 pl-4 pr-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Link href={`/games/${deal.game.slug}`} className="shrink-0">
                            <img
                              src={deal.game.coverImage}
                              alt={title}
                              loading="lazy"
                              decoding="async"
                              className="h-10 w-[72px] rounded-lg object-cover border border-slate-200"
                            />
                          </Link>
                          <div className="min-w-0">
                            <Link
                              href={`/games/${deal.game.slug}`}
                              className="block truncate font-bold text-slate-900 hover:text-indigo-600"
                            >
                              {title}
                            </Link>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                              <span>{gameGenresLoc(deal.game, locale).slice(0, 2).join("/")}</span>
                              {deal.expiresAt && (
                                <>
                                  <span className="text-slate-300">·</span>
                                  <span className="tabular-nums">
                                    {isEn ? `Ends ${deal.expiresAt}` : `截止 ${deal.expiresAt}`}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-extrabold tabular-nums ${getScoreBadgeClasses(
                            deal.game.metacritic
                          )}`}
                        >
                          {deal.game.metacritic}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right text-xs text-slate-400 line-through tabular-nums">
                        {formatPriceLoc(deal.originalPrice, locale)}
                      </td>
                      <td className="px-3 py-3 text-right text-base font-extrabold text-slate-900 tabular-nums">
                        {formatPriceLoc(deal.currentPrice, locale)}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {deal.discountPct > 0 ? (
                          <span className="inline-flex rounded-md bg-rose-600 px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                            -{deal.discountPct}%
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">{isEn ? "MSRP" : "原价"}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {deal.isHistoricalLow ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200 whitespace-nowrap">
                            <Flame className="h-3 w-3 fill-rose-500 text-rose-500" />
                            {isEn ? "All-Time Low" : "历史最低"}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            {isEn ? "Low " : "史低 "}
                            {formatPriceLoc(deal.historicalLowPrice, locale)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          href={`/deals/${deal.storeSlug}`}
                          className={`inline-flex rounded px-2 py-0.5 text-[10px] font-bold ${storeInfo.badgeClass}`}
                        >
                          {deal.storeName}
                        </Link>
                        <div className="mt-0.5 text-[10px] text-slate-500">
                          {regionNoteLoc(deal.regionNote, locale)} · {deal.clickCount}{" "}
                          {isEn ? "clicks" : "次跳转"}
                        </div>
                      </td>
                      <td className="py-3 pl-2 pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <WatchlistButton
                            gameId={deal.game.id}
                            titleZh={deal.game.titleZh}
                            titleEn={deal.game.titleEn}
                          />
                          <a
                            href={deal.affiliateUrl || "#"}
                            target="_blank"
                            rel="sponsored noopener noreferrer"
                            className={`inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-white whitespace-nowrap transition ${
                              deal.isHistoricalLow
                                ? "bg-rose-600 hover:bg-rose-700"
                                : "bg-slate-900 hover:bg-slate-800"
                            }`}
                          >
                            {isEn ? "Get Deal" : "前往购买"}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
