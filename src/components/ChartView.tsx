"use client";

import React, { useMemo, useState } from "react";
import { QueuedImage } from "./QueuedImage";
import Link from "next/link";
import type { Chart } from "@/db/schema";
import type { ChartEntryWithGame, ChartWithPreview } from "@/lib/queries";
import {
  GENRES,
  PLATFORMS,
  chartHrefFromSlug,
  formatGrowth,
  getPlatformLabel,
  getScoreBadgeClasses,
} from "@/lib/constants";
import {
  cadenceLoc,
  chartEditorialLoc,
  chartGeoQuoteLoc,
  chartMethodologyLoc,
  chartSubtitleLoc,
  chartTitleLoc,
  formatCcuExactLoc,
  formatCcuLoc,
  formatPriceLoc,
  gameAltTitleLoc,
  gameGenresLoc,
  gameTitleLoc,
  gameVerdictLoc,
  genreShortLoc,
} from "@/lib/i18n";
import { TrendBadge } from "./TrendBadge";
import { DealCtaButton } from "./DealCtaButton";
import { WatchlistButton } from "./WatchlistButton";
import { useApp } from "./AppProvider";
import {
  Calendar,
  ChevronRight,
  Copy,
  Flame,
  Info,
  LayoutGrid,
  List,
  Quote,
  Scale,
  Search,
  Share2,
  TrendingUp,
  Users,
} from "lucide-react";

interface ChartViewProps {
  chart: Chart;
  entries: ChartEntryWithGame[];
  relatedCharts: ChartWithPreview[];
  isNew100?: boolean;
  isSteamChart?: boolean;
  isUpcomingChart?: boolean;
  chartHeadingOverride?: { title: string; subtitle: string };
}

export function ChartView({
  chart,
  entries,
  relatedCharts,
  isNew100 = false,
  isSteamChart = false,
  isUpcomingChart = false,
  chartHeadingOverride,
}: ChartViewProps) {
  const { locale, openShareCard, notify } = useApp();
  const isEn = locale === "en";

  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("all");
  const [genre, setGenre] = useState("all");
  const [atlOnly, setAtlOnly] = useState(false);
  const [releaseWindow, setReleaseWindow] = useState<"all" | "30" | "90" | "180" | "270">("all");
  const [sortBy, setSortBy] = useState<
    "rank" | "score" | "ccu" | "growth" | "price" | "discount"
  >("rank");
  const [viewMode, setViewMode] = useState<"split" | "table">("table");

  const cTitle = chartTitleLoc(chart, locale);
  const cSubtitle = chartSubtitleLoc(chart, locale);
  const cMethodology = chartMethodologyLoc(chart, locale);
  const cGeoQuote = chartGeoQuoteLoc(
    chart,
    entries[0]?.game.titleEn,
    entries.length,
    locale
  );
  const cEditorial = chartEditorialLoc(chart, locale);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = entries.filter((e) => {
      if (q) {
        const hit =
          e.game.titleZh.toLowerCase().includes(q) ||
          e.game.titleEn.toLowerCase().includes(q) ||
          e.game.developer.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (platform !== "all" && !e.game.platformsJson.includes(platform)) return false;
      if (genre !== "all" && !e.game.genresJson.includes(genre)) return false;
      if (atlOnly && !e.bestDeal?.isHistoricalLow) return false;
      if (isNew100 && releaseWindow !== "all" && e.game.releaseDate) {
        const days = (Date.now() - new Date(e.game.releaseDate).getTime()) / 86400000;
        if (days > Number(releaseWindow)) return false;
      }
      return true;
    });

    if (sortBy !== "rank") {
      list = [...list].sort((a, b) => {
        if (sortBy === "score")
          return b.game.metacritic - a.game.metacritic || b.game.rawgRating - a.game.rawgRating;
        if (sortBy === "ccu") return b.game.steamCcu - a.game.steamCcu;
        if (sortBy === "growth") return b.game.growthRate30d - a.game.growthRate30d;
        if (sortBy === "price") {
          return (a.bestDeal?.currentPrice ?? 9999) - (b.bestDeal?.currentPrice ?? 9999);
        }
        return (b.bestDeal?.discountPct ?? 0) - (a.bestDeal?.discountPct ?? 0);
      });
    }
    return list;
  }, [atlOnly, entries, genre, isNew100, platform, releaseWindow, search, sortBy]);

  const maxCcu = useMemo(
    () => Math.max(1, ...entries.map((e) => e.game.steamCcu)),
    [entries]
  );

  const showSplitFeatured = isNew100 && viewMode === "split";
  const featuredTop10 = showSplitFeatured ? filtered.slice(0, 10) : [];
  const tableRows = showSplitFeatured ? filtered.slice(10) : filtered;
  const updatedLabel = new Date(chart.updatedAt).toISOString().slice(0, 10);

  const copyGeoQuote = async () => {
    const text = isEn
      ? `${cGeoQuote} — Source: gamecharts.cc (${cTitle}, updated ${updatedLabel})`
      : `${cGeoQuote} —— 来源：gamecharts.cc（${cTitle}，更新于 ${updatedLabel}）`;
    try {
      await navigator.clipboard.writeText(text);
      notify(isEn ? "Copied citation quote" : "已复制可引用榜单结论");
    } catch {
      notify(isEn ? "Please copy manually" : "请手动选中文字复制", "info");
    }
  };

  const triggerShare = (entry: ChartEntryWithGame) => {
    openShareCard({
      slug: entry.game.slug,
      titleZh: entry.game.titleZh,
      titleEn: entry.game.titleEn,
      coverImage: entry.game.coverImage,
      chartTitle: cTitle,
      rank: entry.rank,
      rankDelta: entry.rankDelta,
      isNewEntry: entry.isNewEntry,
      metacritic: entry.game.metacritic,
      rawgRating: entry.game.rawgRating,
      bestPrice: entry.bestDeal?.currentPrice ?? null,
      discountPct: entry.bestDeal?.discountPct ?? 0,
      isHistoricalLow: entry.bestDeal?.isHistoricalLow ?? false,
      verdict: gameVerdictLoc(entry.game, locale),
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-indigo-600">{isEn ? "Home" : "首页"}</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <Link href="/charts" className="hover:text-indigo-600">{isEn ? "Charts" : "榜单"}</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="font-medium text-slate-800">{cTitle}</span>
      </nav>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
            {cadenceLoc(chart.updateCadence, locale)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600 tabular-nums">
            <Calendar className="h-3 w-3 text-slate-400" />
            {isEn ? `Updated ${updatedLabel}` : `更新于 ${updatedLabel}`}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 tabular-nums">
            {isEn ? `${entries.length} ranked titles` : `共收录 ${entries.length} 款在榜作品`}
          </span>
          {isNew100 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
              <Flame className="h-3 w-3" />
              {isEn ? "Signature Weekly · ≤12-Month New Releases" : "差异化周更 · 近一年新游黑马窗口"}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {chartHeadingOverride?.title ?? cTitle}
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">
          {chartHeadingOverride?.subtitle ?? cSubtitle}
        </p>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs leading-5 text-slate-600">
          <Info className="mt-0.5 h-4 w-4 text-indigo-600 shrink-0" />
          <div>
            <span className="font-bold text-slate-800">
              {isEn ? "Methodology: " : "公正性口径说明："}
            </span>
            {cMethodology}
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs leading-5 text-indigo-950">
            <Quote className="mt-0.5 h-4 w-4 text-indigo-600 shrink-0" />
            <div>
              <span className="mr-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {isEn ? "Key Takeaway" : "本期可引用结论"}
              </span>
              <span className="font-medium">{cGeoQuote}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={copyGeoQuote}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white transition"
          >
            <Copy className="h-3.5 w-3.5" />
            {isEn ? "Copy Quote" : "复制引用"}
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isEn ? "Filter within chart..." : "榜内筛选游戏名..."}
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            aria-label={isEn ? "Filter by platform" : "按平台筛选"}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">{isEn ? "All Platforms" : "全部平台"}</option>
            {PLATFORMS.map((p) => (
              <option key={p.slug} value={p.slug}>{p.short}</option>
            ))}
          </select>

          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            aria-label={isEn ? "Filter by genre" : "按类型筛选"}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">{isEn ? "All Genres" : "全部类型"}</option>
            {GENRES.map((g) => (
              <option key={g.slug} value={g.slug}>{genreShortLoc(g.slug, g.short, locale)}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAtlOnly((v) => !v)}
            className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition ${
              atlOnly
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {isEn ? "All-Time Lows Only" : "仅看史低"}
          </button>

          {isNew100 && (
            <select
              value={releaseWindow}
              onChange={(e) => setReleaseWindow(e.target.value as typeof releaseWindow)}
              aria-label={isEn ? "Filter by release window" : "按发售时间筛选"}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">{isEn ? "Past 12 Months" : "近一年全部"}</option>
              <option value="30">{isEn ? "Last 30 Days" : "近 30 天"}</option>
              <option value="90">{isEn ? "Last 90 Days" : "近 90 天"}</option>
              <option value="180">{isEn ? "Last 180 Days" : "近 180 天"}</option>
              <option value="270">{isEn ? "Last 270 Days" : "近 270 天"}</option>
            </select>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={isEn ? "Sort by" : "排序方式"}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="rank">{isEn ? "Sort: Chart Rank" : "按榜单默认排位"}</option>
            <option value="score">{isEn ? "Sort: Metacritic" : "按 Metacritic 评分"}</option>
            <option value="ccu">{isEn ? "Sort: Steam Online" : "按 Steam 在线人数"}</option>
            <option value="growth">{isEn ? "Sort: 30d Velocity" : "按 30 天热度增速"}</option>
            <option value="discount">{isEn ? "Sort: Biggest Discount" : "按折扣力度"}</option>
            <option value="price">{isEn ? "Sort: Lowest Price" : "按现价从低到高"}</option>
          </select>

          {isNew100 && (
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setViewMode("split")}
                title={isEn ? "Top 10 cards + compact table" : "前10详细卡 + 紧凑表"}
                className={`rounded-md p-1 transition ${
                  viewMode === "split" ? "bg-white text-indigo-600 shadow-2xs" : "text-slate-500"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                title={isEn ? "Full compact table" : "全量紧凑表"}
                className={`rounded-md p-1 transition ${
                  viewMode === "table" ? "bg-white text-indigo-600 shadow-2xs" : "text-slate-500"
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* NEW 100 Top 1-10 Cards */}
      {showSplitFeatured && featuredTop10.length > 0 && (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {isEn
                ? `Top 1–${featuredTop10.length} Featured Breakout Cards`
                : `Top 1–${featuredTop10.length} 焦点黑马详评卡`}
            </h2>
            <span className="text-xs text-slate-500">
              {isEn
                ? "Index = RAWG × 60% + 30d Velocity × 40%"
                : "综合分 = RAWG 折算 × 60% + 首月热度增速 × 40%"}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {featuredTop10.map((entry) => {
              const { game, bestDeal } = entry;
              const title = gameTitleLoc(game, locale);
              return (
                <article
                  key={entry.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:border-indigo-200 hover:shadow-md sm:flex-row"
                >
                  <Link
                    href={`/games/${game.slug}`}
                    className="relative block aspect-[16/10] w-full shrink-0 overflow-hidden bg-slate-100 sm:aspect-auto sm:w-52"
                  >
                    <QueuedImage
                      src={game.coverImage}
                      alt={title}
                      style={{ objectPosition: game.coverPosition }}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                      <span
                        className={`inline-flex h-7 min-w-[32px] items-center justify-center rounded-lg px-2 text-xs font-extrabold tabular-nums shadow ${
                          entry.rank === 1
                            ? "bg-amber-500 text-white"
                            : entry.rank === 2
                            ? "bg-slate-700 text-white"
                            : entry.rank === 3
                            ? "bg-orange-600 text-white"
                            : "bg-slate-900/90 text-white"
                        }`}
                      >
                        #{entry.rank}
                      </span>
                    </div>
                    <div className="absolute bottom-2 left-2.5 rounded-md bg-emerald-600/95 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums shadow-xs">
                      <TrendingUp className="mr-0.5 inline h-3 w-3" />
                      {isEn ? "30d " : "首月增速 "}
                      {formatGrowth(game.growthRate30d)}
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-4 min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <TrendBadge delta={entry.rankDelta} isNewEntry={entry.isNewEntry} />
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              {isEn ? game.releaseDate : `发售 ${game.releaseDate}`}
                            </span>
                          </div>
                          <Link href={`/games/${game.slug}`}>
                            <h3 className="mt-1 truncate text-base font-bold text-slate-900 group-hover:text-indigo-600">
                              {title}
                            </h3>
                          </Link>
                          <p className="truncate text-[11px] text-slate-500">
                            {[gameAltTitleLoc(game, locale), gameGenresLoc(game, locale).join(" / ")].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <div className="rounded-lg bg-indigo-50 px-2 py-1 text-xs font-extrabold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                            {entry.compositeScore.toFixed(1)}
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            MC {game.metacritic}
                          </div>
                        </div>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">
                        {gameVerdictLoc(game, locale)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <div className="flex items-center gap-1.5">
                        <WatchlistButton
                          gameId={game.id}
                          titleZh={game.titleZh}
                          titleEn={game.titleEn}
                        />
                        <button
                          type="button"
                          onClick={() => triggerShare(entry)}
                          title={isEn ? "Share rank card" : "生成分享排位卡片"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-indigo-200 hover:text-indigo-600"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <DealCtaButton deal={bestDeal} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact Table */}
      {(tableRows.length > 0 || filtered.length === 0) && (
        <section className="mt-6">
          {showSplitFeatured && tableRows.length > 0 && (
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {isEn
                  ? `Ranks #11–${filtered.length} Compact Trend Table`
                  : `第 11–${filtered.length} 名 紧凑趋势排行表`}
              </h2>
              <span className="text-xs text-slate-500">
                {isEn
                  ? "Release dates, WoW movement & live concurrency"
                  : "含发售日期、较上周爬升幅度与实时在线热度"}
              </span>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
              <p className="text-sm font-medium text-slate-600">
                {isEn ? "No matching games in this chart" : "当前筛选条件下暂无在榜游戏"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPlatform("all");
                  setGenre("all");
                  setAtlOnly(false);
                }}
                className="mt-3 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                {isEn ? "Reset Filters" : "重置全部筛选"}
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <div className="hidden lg:block">
                <table className="w-full table-fixed border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="w-14 py-3 pl-4 pr-2 text-center">{isEn ? "Rank" : "名次"}</th>
                      <th className="px-3 py-3">{isEn ? "Game" : "游戏"}</th>
                      {isNew100 || isUpcomingChart ? (
                        <th className="w-28 px-3 py-3">{isEn ? "Release" : "发售日期"}</th>
                      ) : null}
                      <th className="w-20 px-3 py-3 text-center">{isEn ? "Score" : "评分"}</th>
                      <th className="w-32 px-3 py-3">
                        {isUpcomingChart
                          ? isEn
                            ? "Follows"
                            : "心愿关注"
                          : isNew100
                          ? isEn
                            ? "30d / Online"
                            : <><span className="xl:hidden">增速/在线</span><span className="hidden xl:inline">首月增速/在线</span></>
                          : isEn
                          ? "Steam CCU"
                          : "Steam 在线"}
                      </th>
                      <th className="w-36 px-3 py-3 text-right">
                        {isUpcomingChart
                          ? isEn
                            ? "Pre-Order"
                            : "预购参考"
                          : isEn
                          ? "Best Price"
                          : <><span className="xl:hidden">最低价</span><span className="hidden xl:inline">当前最低价</span></>}
                      </th>
                      <th className="w-32 py-3 pl-2 pr-4 text-right">{isEn ? "Actions" : "操作"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {tableRows.map((entry) => {
                      const { game, bestDeal } = entry;
                      const title = gameTitleLoc(game, locale);
                      const ccuPct = Math.round((game.steamCcu / maxCcu) * 100);
                      return (
                        <tr key={entry.id} className="group transition-colors hover:bg-indigo-50/30">
                          <td className="py-3 pl-4 pr-2 text-center">
                            <span
                              className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-md px-1.5 text-xs font-extrabold tabular-nums ${
                                entry.rank === 1
                                  ? "bg-amber-500 text-white"
                                  : entry.rank === 2
                                  ? "bg-slate-700 text-white"
                                  : entry.rank === 3
                                  ? "bg-orange-600 text-white"
                                  : "text-slate-700 bg-slate-100"
                              }`}
                            >
                              {entry.rank}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <Link href={`/games/${game.slug}`} className="shrink-0">
                                <QueuedImage
                                  src={game.coverImage}
                                  alt={title}
                                  style={{ objectPosition: game.coverPosition }}
                                  className="h-10 w-[72px] rounded-lg object-cover border border-slate-200/80 transition group-hover:scale-[1.03]"
                                />
                              </Link>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <Link
                                    href={`/games/${game.slug}`}
                                    className="truncate font-bold text-slate-900 hover:text-indigo-600"
                                  >
                                    {title}
                                  </Link>
                                  {game.isNewRelease && (
                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 shrink-0">
                                      {isEn ? "NEW" : "新游"}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                                  {gameAltTitleLoc(game, locale) && (
                                    <>
                                      <span className="truncate max-w-[190px]">
                                        {gameAltTitleLoc(game, locale)}
                                      </span>
                                      <span className="text-slate-300">·</span>
                                    </>
                                  )}
                                  <span>{gameGenresLoc(game, locale).slice(0, 2).join("/")}</span>
                                  <span className="hidden xl:inline text-slate-300">·</span>
                                  <span className="hidden xl:inline text-slate-400">
                                    {game.platformsJson.map(getPlatformLabel).join(" / ")}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          {isNew100 || isUpcomingChart ? (
                            <td className="px-3 py-3 text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                              {game.releaseDate}
                            </td>
                          ) : null}
                          <td className="px-3 py-3 text-center tabular-nums">
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-xs font-extrabold ${getScoreBadgeClasses(
                                game.metacritic
                              )}`}
                            >
                              {game.metacritic}
                            </span>
                            <div className="mt-0.5 text-[10px] text-slate-400">
                              RAWG {game.rawgRating.toFixed(2)}
                            </div>
                          </td>
                          <td className="px-3 py-3 tabular-nums">
                            {isUpcomingChart ? (
                              <div>
                                <div className="text-xs font-bold text-slate-800">
                                  {formatCcuLoc(game.wishlistCount, locale)} {isEn ? "follows" : "关注"}
                                </div>
                                <div className="text-[10px] font-semibold text-emerald-600">
                                  {isEn ? "Buzz " : "热度 "}
                                  {formatGrowth(game.growthRate30d)}
                                </div>
                              </div>
                            ) : isNew100 ? (
                              <div>
                                <div className="text-xs font-bold text-emerald-600">
                                  {formatGrowth(game.growthRate30d)}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  {isEn ? "CCU " : "在线 "}
                                  {formatCcuLoc(game.steamCcu, locale)}
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className="flex items-center gap-1 text-xs font-bold text-slate-800">
                                  <Users className="h-3 w-3 text-slate-400" />
                                  {isSteamChart
                                    ? formatCcuExactLoc(game.steamCcu, locale)
                                    : formatCcuLoc(game.steamCcu, locale)}
                                </div>
                                {isSteamChart && game.steamCcu > 0 ? (
                                  <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                      className="h-full rounded-full bg-indigo-600"
                                      style={{ width: `${Math.max(6, ccuPct)}%` }}
                                    />
                                  </div>
                                ) : (
                                  <div className="text-[10px] text-slate-400">
                                    {game.steamPositivePct}% {isEn ? "positive" : "好评"}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className="flex flex-col items-end">
                              <DealCtaButton deal={bestDeal} isUpcoming={game.isUpcoming} />
                              {bestDeal && bestDeal.discountPct > 0 && (
                                <span className="mt-0.5 max-w-full truncate text-[10px] text-slate-400 tabular-nums">
                                  {isEn ? "MSRP " : "原价 "}
                                  <s className="mr-1">{formatPriceLoc(bestDeal.originalPrice, locale)}</s>
                                  {bestDeal.storeName}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 pl-2 pr-4">
                            <div className="flex items-center justify-end gap-1">
                              <WatchlistButton
                                gameId={game.id}
                                titleZh={game.titleZh}
                                titleEn={game.titleEn}
                              />
                              <Link
                                href={`/tools/compare?a=${game.slug}`}
                                title={isEn ? "Compare with another game" : "与其他游戏对比"}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-700"
                              >
                                <Scale className="h-3.5 w-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => triggerShare(entry)}
                                title={isEn ? "Share rank card" : "生成可分享排位卡"}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-indigo-200 hover:text-indigo-600"
                              >
                                <Share2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {/* Compact responsive cards below lg — no horizontal scroll */}
              <ul className="divide-y divide-slate-100 lg:hidden">
                {tableRows.map((entry) => {
                  const { game, bestDeal } = entry;
                  const title = gameTitleLoc(game, locale);
                  return (
                    <li key={entry.id} className="flex items-center gap-3 px-3 py-3 sm:px-4">
                      <span
                        className={`inline-flex h-7 w-8 shrink-0 items-center justify-center rounded-md text-xs font-extrabold tabular-nums ${
                          entry.rank === 1
                            ? "bg-amber-100 text-amber-700"
                            : entry.rank === 2
                            ? "bg-slate-200 text-slate-600"
                            : entry.rank === 3
                            ? "bg-orange-100 text-orange-700"
                            : "bg-slate-50 text-slate-500"
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <img
                        src={game.coverImage}
                        alt=""
                        loading="lazy"
                        className="h-12 w-9 shrink-0 rounded-md object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/games/${game.slug}`}
                          className="block truncate text-sm font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {title}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 tabular-nums">
                          {(isNew100 || isUpcomingChart) && <span>{game.releaseDate}</span>}
                          {isNew100 && <span>{isEn ? "30d " : "首月 "}{formatGrowth(game.growthRate30d)}</span>}
                          <span>MC {game.metacritic ?? "—"}</span>
                        </div>
                      </div>
                      <DealCtaButton deal={bestDeal} isUpcoming={game.isUpcoming} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {isEn ? "Editorial Commentary" : "编辑部深度点评"}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-7 text-slate-700">{cEditorial}</p>
          {isNew100 && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              {isEn ? (
                <>
                  <strong>Chart Graduation Rule:</strong> Entries automatically display a &ldquo;NEW&rdquo; badge on their detail page; after 90 days they graduate into the{" "}
                  <Link href="/charts/2026" className="font-semibold text-indigo-600 hover:underline">
                    Best of 2026
                  </Link>{" "}
                  annual chart pool.
                </>
              ) : (
                <>
                  <strong>榜单流转规则：</strong>所有入榜游戏均已在详情页自动挂载「新游」徽章；发售满 90 天后将从本榜自然毕业并转入{" "}
                  <Link href="/charts/2026" className="font-semibold text-indigo-600 hover:underline">
                    2026 年度榜
                  </Link>{" "}
                  候选池，确保榜单鲜活与内容长效沉淀。
                </>
              )}
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">
            {isEn ? "Related Charts" : "相关榜单推荐"}
          </h2>
          <div className="mt-3 space-y-2">
            {relatedCharts.map((rc) => (
              <Link
                key={rc.slug}
                href={chartHrefFromSlug(rc.slug)}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 transition hover:border-indigo-200 hover:bg-indigo-50/40"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-slate-900">
                    {chartTitleLoc(rc, locale)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                    {rc.topGame
                      ? `#1 ${gameTitleLoc(rc.topGame, locale)}`
                      : cadenceLoc(rc.updateCadence, locale)}
                  </div>
                </div>
                <span className="ml-2 shrink-0 text-[11px] font-semibold text-indigo-600 tabular-nums">
                  {rc.entryCount} {isEn ? "→" : "款 →"}
                </span>
              </Link>
            ))}
          </div>
        </aside>
      </section>
    </div>
  );
}
