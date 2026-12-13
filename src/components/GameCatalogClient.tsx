"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { GameWithBestDeal } from "@/lib/queries";
import { GENRES, PLATFORMS, YEARS, getPlatformLabel, getScoreBadgeClasses } from "@/lib/constants";
import {
  formatCcuLoc,
  gameGenresLoc,
  gameTitleLoc,
  gameVerdictLoc,
  genreLabelLoc,
} from "@/lib/i18n";
import { useApp } from "./AppProvider";
import { DealCtaButton } from "./DealCtaButton";
import { WatchlistButton } from "./WatchlistButton";
import { Search, Users, X } from "lucide-react";

interface GameCatalogClientProps {
  initialGames: GameWithBestDeal[];
  initialQuery?: string;
  initialGenre?: string;
  initialPlatform?: string;
}

export function GameCatalogClient({
  initialGames,
  initialQuery = "",
  initialGenre = "all",
  initialPlatform = "all",
}: GameCatalogClientProps) {
  const { locale } = useApp();
  const isEn = locale === "en";

  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre);
  const [platform, setPlatform] = useState(initialPlatform);
  const [year, setYear] = useState("all");
  const [atlOnly, setAtlOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"rating" | "ccu" | "newest" | "price" | "discount">("rating");
  const PAGE_SIZE = 50;
  const [page, setPage] = useState(1);

  // Any filter/sort change invalidates the current page
  useEffect(() => {
    setPage(1);
  }, [query, genre, platform, year, atlOnly, newOnly, sortBy]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = initialGames.filter((g) => {
      if (q) {
        const hit =
          g.titleZh.toLowerCase().includes(q) ||
          g.titleEn.toLowerCase().includes(q) ||
          g.developer.toLowerCase().includes(q) ||
          g.publisher.toLowerCase().includes(q) ||
          g.tagsJson.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      if (genre !== "all" && !g.genresJson.includes(genre)) return false;
      if (platform !== "all" && !g.platformsJson.includes(platform)) return false;
      if (year !== "all" && String(g.releaseYear) !== year) return false;
      if (atlOnly && !g.bestDeal?.isHistoricalLow) return false;
      if (newOnly && !(g.isNewRelease && !g.isUpcoming)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "ccu") return b.steamCcu - a.steamCcu;
      if (sortBy === "newest") return b.releaseDate.localeCompare(a.releaseDate);
      if (sortBy === "price") {
        return (a.bestDeal?.currentPrice ?? 9999) - (b.bestDeal?.currentPrice ?? 9999);
      }
      if (sortBy === "discount") {
        return (b.bestDeal?.discountPct ?? 0) - (a.bestDeal?.discountPct ?? 0);
      }
      return b.metacritic - a.metacritic || b.rawgRating - a.rawgRating;
    });
    return list;
  }, [atlOnly, genre, initialGames, newOnly, platform, query, sortBy, year]);

  const hasFilters =
    Boolean(query.trim()) ||
    genre !== "all" ||
    platform !== "all" ||
    year !== "all" ||
    atlOnly ||
    newOnly;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageGames = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const gotoPage = (next: number) => {
    setPage(Math.min(Math.max(1, next), totalPages));
    document.getElementById("games-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const resetAll = () => {
    setQuery("");
    setGenre("all");
    setPlatform("all");
    setYear("all");
    setAtlOnly(false);
    setNewOnly(false);
    setSortBy("rating");
  };

  return (
    <div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isEn ? "Search title, studio, or tag..." : "搜索中英文名、开发商或标签..."}
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            aria-label={isEn ? "Genre" : "类型筛选"}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 md:col-span-2"
          >
            <option value="all">{isEn ? "All Genres" : "全部类型"}</option>
            {GENRES.map((g) => (
              <option key={g.slug} value={g.slug}>{genreLabelLoc(g.slug, g.label, locale)}</option>
            ))}
          </select>

          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            aria-label={isEn ? "Platform" : "平台筛选"}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 md:col-span-2"
          >
            <option value="all">{isEn ? "All Platforms" : "全部平台"}</option>
            {PLATFORMS.map((p) => (
              <option key={p.slug} value={p.slug}>{p.short}</option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            aria-label={isEn ? "Release year" : "年份筛选"}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 md:col-span-2"
          >
            <option value="all">{isEn ? "All Years" : "全部年份"}</option>
            <option value="2027">{isEn ? "2027 (Upcoming)" : "2027（即将发售）"}</option>
            {YEARS.map((y) => (
              <option key={y} value={String(y)}>{isEn ? String(y) : `${y} 年`}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={isEn ? "Sort" : "排序"}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 md:col-span-2"
          >
            <option value="rating">{isEn ? "Highest Rated" : "评分最高"}</option>
            <option value="ccu">{isEn ? "Most Played" : "在线最热"}</option>
            <option value="newest">{isEn ? "Newest First" : "最新发售"}</option>
            <option value="discount">{isEn ? "Biggest Discount" : "折扣最大"}</option>
            <option value="price">{isEn ? "Lowest Price" : "现价最低"}</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAtlOnly((v) => !v)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                atlOnly
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {isEn ? "All-Time Lows Only" : "仅看历史最低价"}
            </button>
            <button
              type="button"
              onClick={() => setNewOnly((v) => !v)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                newOnly
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {isEn ? "90-Day New Releases" : "仅看近 90 天新游"}
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="text-xs font-medium text-slate-500 hover:text-indigo-600"
              >
                {isEn ? "Clear all" : "清除筛选"}
              </button>
            )}
          </div>

          <span className="text-xs text-slate-500 tabular-nums">
            {isEn ? (
              <>
                Page <strong className="text-slate-900">{safePage}</strong> / {totalPages} ·{" "}
                <strong className="text-slate-900">{filtered.length}</strong> indexed games
              </>
            ) : (
              <>
                第 <strong className="text-slate-900">{safePage}</strong> / {totalPages} 页 · 共匹配{" "}
                <strong className="text-slate-900">{filtered.length}</strong> 款已入库游戏
              </>
            )}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="text-sm font-medium text-slate-600">
            {isEn ? "No games match your current filters" : "没有找到符合条件的游戏"}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {isEn ? "Show All Games" : "显示全部游戏"}
          </button>
        </div>
      ) : (
        <div id="games-grid" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {pageGames.map((game, gi) => {
            const title = gameTitleLoc(game, locale);
            return (
              <article
                key={game.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                <Link
                  href={`/games/${game.slug}`}
                  className="relative block aspect-[16/9] overflow-hidden bg-slate-100"
                >
                  <img
                    src={game.coverImage}
                    alt={title}
                    loading={gi === 0 ? "eager" : "lazy"}
                    fetchPriority={gi === 0 ? "high" : undefined}
                    decoding="async"
                    style={{ objectPosition: game.coverPosition }}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute left-2.5 top-2.5 flex items-center gap-1">
                    {game.isNewRelease && (
                      <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        {isEn ? "NEW" : "新游"}
                      </span>
                    )}
                    {game.isUpcoming && (
                      <span className="rounded bg-slate-900/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        {isEn ? "UPCOMING" : "即将发售"}
                      </span>
                    )}
                  </div>
                  <div className="absolute right-2.5 top-2.5">
                    <WatchlistButton
                      gameId={game.id}
                      titleZh={game.titleZh}
                      titleEn={game.titleEn}
                      variant="overlay"
                    />
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/games/${game.slug}`} className="min-w-0 flex-1">
                      <h2 className="truncate text-[15px] font-bold text-slate-900 group-hover:text-indigo-600">
                        {title}
                      </h2>
                      <p className="truncate text-[11px] text-slate-500">
                        {game.releaseDate} · {gameGenresLoc(game, locale).slice(0, 2).join("/")}
                      </p>
                    </Link>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-extrabold tabular-nums ${getScoreBadgeClasses(
                        game.metacritic
                      )}`}
                    >
                      {game.metacritic}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-2 flex-1 text-xs leading-5 text-slate-600">
                    {gameVerdictLoc(game, locale)}
                  </p>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                      {game.steamCcu > 0 ? (
                        <>
                          <Users className="h-3 w-3 text-slate-400" />
                          <span>{formatCcuLoc(game.steamCcu, locale)}</span>
                        </>
                      ) : (
                        <span>{game.platformsJson.map(getPlatformLabel).slice(0, 2).join("/")}</span>
                      )}
                    </div>
                    <DealCtaButton deal={game.bestDeal} isUpcoming={game.isUpcoming} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label={isEn ? "Pagination" : "分页"}
          className="mt-6 flex items-center justify-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => gotoPage(safePage - 1)}
            disabled={safePage === 1}
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 enabled:hover:border-indigo-200 enabled:hover:text-indigo-600 disabled:opacity-40"
          >
            {isEn ? "Prev" : "上一页"}
          </button>
          {paginationRange(safePage, totalPages).map((p, i) =>
            p === "…" ? (
              <span key={`gap-${i}`} className="px-1 text-xs text-slate-400">…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => gotoPage(p)}
                aria-current={p === safePage ? "page" : undefined}
                className={`h-9 min-w-9 rounded-lg border px-2.5 text-xs font-bold tabular-nums transition ${
                  p === safePage
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 text-slate-600 enabled:hover:border-indigo-200 enabled:hover:text-indigo-600"
                }`}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => gotoPage(safePage + 1)}
            disabled={safePage === totalPages}
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 enabled:hover:border-indigo-200 enabled:hover:text-indigo-600 disabled:opacity-40"
          >
            {isEn ? "Next" : "下一页"}
          </button>
        </nav>
      )}
    </div>
  );
}

// Compact page list with ellipsis: 1 … around(current) … last
function paginationRange(current: number, total: number): Array<number | "…"> {
  const set = new Set<number>([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  const nums = [...set].sort((a, b) => a - b);
  const out: Array<number | "…"> = [];
  let prev = 0;
  for (const n of nums) {
    if (n - prev > 1) out.push("…");
    out.push(n);
    prev = n;
  }
  return out;
}
