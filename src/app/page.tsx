import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import Link from "next/link";
import { getHomePageData } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import {
  DATA_SNAPSHOT_DATE,
  chartHrefFromSlug,
  getPlatformLabel,
  getScoreBadgeClasses,
  getStoreInfo,
} from "@/lib/constants";
import {
  blogCategoryLoc,
  blogExcerptLoc,
  blogTitleLoc,
  cadenceLoc,
  chartGeoQuoteLoc,
  chartSubtitleLoc,
  chartTitleLoc,
  formatPriceLoc,
  formatReleaseBadgeLoc,
  gameGenresLoc,
  gameTitleLoc,
  regionNoteLoc,
} from "@/lib/i18n";
import { buildWebsiteJsonLd } from "@/lib/schema-org";
import type { Metadata } from "next";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: {
          absolute:
            "Global Game Charts Top 100 (Recalculated Mondays) · Price Tracker | gamecharts",
        },
        description:
          "600+ PC/PS5/Xbox/Switch 2 games ranked and price-tracked: Top 100 recalculated every Monday with published criteria, New Releases 100, live Steam charts and daily all-time-low comparison across 6 stores.",
        alternates: {
          canonical: canonicalPath("/"),
          languages: languageAlternates("/"),
        },
      }
    : {
        title: {
          absolute:
            "全球游戏排行榜与Steam史低比价 | Top100·新游推荐·游戏评分 | gamecharts",
        },
        description:
          "覆盖 600+ 款 PC/PS5/Xbox/Switch 游戏的排行榜与价格追踪：全球 Top 100 每周一重算，新游榜聚焦 90 天黑马，每日同步 Steam 等 6 家商店历史低价，一眼看出该不该入手。",
        alternates: {
          canonical: canonicalPath("/"),
          languages: languageAlternates("/"),
        },
      };
})();
import { HeroTop10Carousel } from "@/components/HeroTop10Carousel";
import { WatchlistButton } from "@/components/WatchlistButton";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Clock,
  ExternalLink,
  Flame,
  Gamepad2,
  Monitor,
  Scale,
  Shuffle,
  Sparkles,
  Tag,
  TrendingUp,
  Trophy,
} from "lucide-react";

function matrixIcon(slug: string) {
  if (slug === "top-100") return <Trophy className="h-4 w-4 text-amber-600" />;
  if (slug === "new-100") return <Flame className="h-4 w-4 text-rose-600" />;
  if (slug === "steam") return <TrendingUp className="h-4 w-4 text-emerald-600" />;
  if (slug === "upcoming") return <CalendarClock className="h-4 w-4 text-indigo-600" />;
  if (slug === "2026") return <Sparkles className="h-4 w-4 text-violet-600" />;
  if (slug.startsWith("platform-")) return <Monitor className="h-4 w-4 text-slate-700" />;
  return <Gamepad2 className="h-4 w-4 text-indigo-600" />;
}

export default async function HomePage() {
  const [
    locale,
    {
      heroTop10,
      new100Highlight,
      chartMatrix,
      atlDeals,
      releaseFeed,
      latestPosts,
      stats,
    },
  ] = await Promise.all([getServerLocale(), getHomePageData()]);
  const isEn = locale === "en";
  const jsonLd = buildWebsiteJsonLd();
  const new100Preview = chartMatrix.find((c) => c.slug === "new-100");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero + Weekly Top 10 Carousel */}
      <section className="border-b border-slate-200/80 bg-gradient-to-b from-white via-white to-[#F8F9FA]">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-7 sm:px-6 sm:pt-9">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>{isEn ? `Updated ${DATA_SNAPSHOT_DATE}` : `更新于 ${DATA_SNAPSHOT_DATE}`}</span>
                <span className="text-slate-300">·</span>
                <span>{isEn ? `${stats.gamesCount} indexed games` : `${stats.gamesCount} 款精选入库`}</span>
                <span className="text-slate-300">·</span>
                <span>{isEn ? `${stats.chartsCount} citable charts` : `${stats.chartsCount} 个可引用榜单`}</span>
                <span className="text-slate-300">·</span>
                <span className="font-semibold text-rose-600">
                  {isEn ? `${stats.atlCount} all-time lows` : `${stats.atlCount} 款正在史低`}
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {isEn ? (
                  <>
                    Global Game Rankings,{" "}
                    <span className="text-indigo-600">Data-Backed</span> · Editor-Selected
                  </>
                ) : (
                  <>全球游戏排行榜</>
                )}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                {isEn
                  ? "Aggregating RAWG scores, Metacritic averages, and live Steam concurrency with zero paid slots. Explore the Global Top 100, 90-day New Releases 100, and daily verified all-time lows."
                  : "聚合 RAWG 评分、Metacritic 均分与 Steam 实时在线热度，榜单排序口径全程公开。直达全球 Top 100、近 90 天新游黑马榜与每日多商店史低比价。"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/charts/new-100"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 whitespace-nowrap"
              >
                <Flame className="h-3.5 w-3.5" />
                {isEn ? "New Releases 100" : "新游排行榜 100"}
              </Link>
              <Link
                href="/deals/today"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 whitespace-nowrap"
              >
                <Tag className="h-3.5 w-3.5" />
                {isEn ? "Today's Lows" : "今日史低"}
              </Link>
              <Link
                href="/tools/random"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap"
              >
                <Shuffle className="h-3.5 w-3.5 text-indigo-600" />
                {isEn ? "Random Picker" : "随机推荐"}
              </Link>
              <Link
                href="/tools/compare"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap"
              >
                <Scale className="h-3.5 w-3.5 text-emerald-600" />
                {isEn ? "Compare" : "两游对比"}
              </Link>
            </div>
          </div>

          <HeroTop10Carousel entries={heroTop10} />

          {new100Highlight && (
            <Link
              href="/charts/new-100"
              className="mt-5 flex flex-col gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-2.5 text-xs transition hover:border-indigo-300 hover:bg-indigo-50 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <span className="shrink-0 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {isEn ? "New 100 Brief" : "New 100 周报"}
                </span>
                <span className="truncate font-medium text-indigo-950">
                  {chartGeoQuoteLoc(
                    new100Highlight,
                    new100Preview?.topGame?.titleEn,
                    new100Preview?.entryCount ?? 18,
                    locale
                  )}
                </span>
              </div>
              <span className="shrink-0 font-bold text-indigo-700 whitespace-nowrap">
                {isEn ? "View movers chart ↗" : "查看黑马爬升曲线 ↗"}
              </span>
            </Link>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 pt-12 sm:px-6">
        {/* Charts Entry Matrix */}
        <section>
          <div className="mb-4 flex items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                {isEn ? "Browse Charts Matrix" : "榜单入口矩阵"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isEn
                  ? "Flagship rankings, 90-day breakout hits, annual archives, genres & platforms"
                  : "覆盖旗舰总榜、增量新游、年度归档、分类型与全平台程序化榜单"}
              </p>
            </div>
            <Link
              href="/charts"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              {isEn ? `All ${stats.chartsCount} charts` : `全部 ${stats.chartsCount} 个榜单`}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {chartMatrix.map((chart) => {
              const isFeatured = chart.slug === "new-100";
              return (
                <Link
                  key={chart.slug}
                  href={chartHrefFromSlug(chart.slug)}
                  className={`group flex flex-col justify-between rounded-xl border bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md ${
                    isFeatured
                      ? "border-indigo-300 ring-1 ring-indigo-100"
                      : "border-slate-200 hover:border-indigo-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 group-hover:bg-indigo-50 transition-colors">
                        {matrixIcon(chart.slug)}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isFeatured
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {isFeatured
                          ? isEn
                            ? "Featured"
                            : "重点榜单"
                          : cadenceLoc(chart.updateCadence, locale)}
                      </span>
                    </div>
                    <h3 className="mt-3 text-[15px] font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {chartTitleLoc(chart, locale, true)}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                      {chartSubtitleLoc(chart, locale)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
                    <span className="truncate text-slate-600">
                      {chart.topGame ? (
                        <>
                          #1 <strong className="text-slate-900">{gameTitleLoc(chart.topGame, locale)}</strong>
                        </>
                      ) : isEn ? (
                        "Open chart"
                      ) : (
                        "点击进入榜单"
                      )}
                    </span>
                    <span className="ml-2 shrink-0 font-bold text-indigo-600 tabular-nums">
                      {chart.entryCount} {isEn ? "games" : "款游戏"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Today's Historical Lows */}
        <section>
          <div className="mb-4 flex items-end justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                  {isEn ? "Today's All-Time Lows" : "今日史低"}
                </h2>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
                  {isEn ? "Refreshed Daily" : "每日比价更新"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {isEn
                  ? "Verified lowest prices across Steam, Fanatical, CDKeys, GMG & Epic Games"
                  : "实时核验 Steam、Fanatical、CDKeys、GMG 等多渠道报价，仅展示真历史最低价"}
              </p>
            </div>
            <Link
              href="/deals/today"
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 whitespace-nowrap"
            >
              {isEn ? "All live deals" : "查看全部优惠"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-2xs">
            {atlDeals.map((deal) => {
              const store = getStoreInfo(deal.storeSlug);
              const title = gameTitleLoc(deal.game, locale);
              return (
                <div
                  key={deal.id}
                  className="flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-rose-50/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                            <Link href={`/games/${deal.game.slug}`} className="shrink-0">
                            <img
                              src={deal.game.coverImage}
                              alt={title}
                              loading="lazy"
                              style={{ objectPosition: deal.game.coverPosition }}
                        className="h-11 w-20 rounded-lg object-cover border border-slate-200/80"
                      />
                    </Link>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/games/${deal.game.slug}`}
                          className="truncate text-sm font-bold text-slate-900 hover:text-indigo-600"
                        >
                          {title}
                        </Link>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${getScoreBadgeClasses(
                            deal.game.metacritic
                          )}`}
                        >
                          MC {deal.game.metacritic}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
                          <Flame className="h-2.5 w-2.5 fill-rose-500 text-rose-500" />
                          {isEn ? "Historical Low" : "史低"}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <Link
                          href={`/deals/${deal.storeSlug}`}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${store.badgeClass}`}
                        >
                          {deal.storeName}
                        </Link>
                        <span>{regionNoteLoc(deal.regionNote, locale)}</span>
                        <span className="text-slate-300">·</span>
                        <span>{gameGenresLoc(deal.game, locale).slice(0, 2).join("/")}</span>
                        {deal.expiresAt && (
                          <>
                            <span className="hidden sm:inline text-slate-300">·</span>
                            <span className="hidden sm:inline tabular-nums">
                              {isEn ? `Ends ${deal.expiresAt}` : `截止 ${deal.expiresAt}`}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-extrabold text-white">
                        -{deal.discountPct}%
                      </span>
                      <s className="text-xs text-slate-400">
                        {formatPriceLoc(deal.originalPrice, locale)}
                      </s>
                      <span className="text-lg font-extrabold text-slate-900">
                        {formatPriceLoc(deal.currentPrice, locale)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <WatchlistButton
                        gameId={deal.game.id}
                        titleZh={deal.game.titleZh}
                        titleEn={deal.game.titleEn}
                      />
                      <a
                        href={deal.affiliateUrl || "#"}
                        target="_blank"
                        rel="sponsored noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 transition whitespace-nowrap"
                      >
                        {isEn ? "Get Deal" : "去购买"}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* New & Upcoming Releases */}
        <section>
          <div className="mb-4 flex items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                {isEn ? "New & Upcoming Release Radar" : "新游速递与发售日历"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isEn
                  ? "Pre-order countdowns for major upcoming launches plus fresh acclaimed releases"
                  : "抢先收藏本月压轴大作预购，以及刚刚解锁的高分口碑新作"}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold whitespace-nowrap">
              <Link href="/charts/upcoming" className="text-slate-600 hover:text-indigo-600">
                {isEn ? "Upcoming ›" : "即将发售 ›"}
              </Link>
              <Link href="/charts/new" className="text-indigo-600 hover:text-indigo-700">
                {isEn ? "Latest ›" : "最新发售 ›"}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {releaseFeed.map((game) => {
              const title = gameTitleLoc(game, locale);
              return (
                <article
                  key={game.id}
                  className="group flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs transition hover:border-indigo-200 hover:shadow-sm"
                >
                  <Link
                    href={`/games/${game.slug}`}
                    className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-100"
                  >
                    <img
                      src={game.coverImage}
                      alt={title}
                      loading="lazy"
                      style={{ objectPosition: game.coverPosition }}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          game.isUpcoming
                            ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
                            : "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200"
                        }`}
                      >
                        {formatReleaseBadgeLoc(
                          game.releaseDate,
                          game.isUpcoming,
                          game.isNewRelease,
                          locale
                        )}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {game.releaseDate}
                      </span>
                    </div>
                    <Link href={`/games/${game.slug}`}>
                      <h3 className="mt-1 truncate text-sm font-bold text-slate-900 group-hover:text-indigo-600">
                        {title}
                      </h3>
                    </Link>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] text-slate-500">
                        {game.platformsJson.map(getPlatformLabel).join(" / ")}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {game.bestDeal && (
                          <a
                            href={game.bestDeal.affiliateUrl || "#"}
                            target="_blank"
                            rel="sponsored noopener noreferrer"
                            className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-800 tabular-nums hover:bg-indigo-600 hover:text-white transition"
                          >
                            {game.isUpcoming
                              ? isEn
                                ? "Pre"
                                : "预购"
                              : isEn
                              ? "From"
                              : "低至"}{" "}
                            {formatPriceLoc(game.bestDeal.currentPrice, locale)}
                          </a>
                        )}
                        <WatchlistButton
                          gameId={game.id}
                          titleZh={game.titleZh}
                          titleEn={game.titleEn}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Latest 3 Editorial Blog Posts */}
        <section>
          <div className="mb-4 flex items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                {isEn ? "Editorial Features & Versus Guides" : "编辑专栏与对比评测"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isEn
                  ? "Weekly chart breakdowns, annual roundups, and side-by-side buying advice"
                  : "周更深度榜单解读、年度盘点与「A vs B 值不值」理性避坑指南"}
              </p>
            </div>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              {isEn ? "Read all articles" : "阅读全部专栏"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {latestPosts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                  <img
                    src={post.coverImage}
                    alt={blogTitleLoc(post, locale)}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-indigo-700 shadow-2xs">
                    {blogCategoryLoc(post.category, locale)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="line-clamp-2 text-base font-bold leading-6 text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {blogTitleLoc(post, locale)}
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-xs leading-5 text-slate-600">
                    {blogExcerptLoc(post, locale)}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3 w-3" />
                      {post.authorName}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />
                        {isEn ? `${post.readMinutes} min` : `${post.readMinutes} 分钟`}
                      </span>
                      <span>{post.publishedAt}</span>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
