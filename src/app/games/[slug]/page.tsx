import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getGameDetailBySlug,
  getAllGamesWithBestDeal,
  jpgCover,
} from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import type { SpecEntry } from "@/data/game-specs";

const SPEC_ICONS = {
  os: MonitorSmartphone,
  cpu: Cpu,
  ram: MemoryStick,
  gpu: Gauge,
  storage: HardDrive,
} as const;

function SpecList({ entry, isEn }: { entry: SpecEntry; isEn: boolean }) {
  const rows: Array<[keyof SpecEntry, string]> = [
    ["os", isEn ? "OS" : "操作系统"],
    ["cpu", isEn ? "CPU" : "处理器"],
    ["ram", isEn ? "Memory" : "内存"],
    ["gpu", isEn ? "GPU" : "显卡"],
    ["storage", isEn ? "Storage" : "存储空间"],
  ];
  return (
    <ul className="space-y-2">
      {rows.map(([key, label]) => {
        const Icon = SPEC_ICONS[key];
        return (
          <li key={key} className="flex items-start gap-2 text-xs leading-5">
            <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="w-16 shrink-0 font-semibold text-slate-500">{label}</span>
            <span className="text-slate-700">{entry[key]}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function generateStaticParams() {
  return getAllGamesWithBestDeal().map((g) => ({ slug: g.slug }));
}
import { buildVideoGameJsonLd } from "@/lib/schema-org";
import { getReviewCount, starValue } from "@/data/steam-review-counts";
import {
  formatGrowth,
  formatPrice,
  getPlatformFullLabel,
  getPlatformLabel,
  getScoreBadgeClasses,
  getStoreInfo,
  officialStoreLinks,
  storeSearchUrl,
} from "@/lib/constants";
import {
  RADAR_LABELS_LOC,
    chartTitleLoc,
    formatCcuExactLoc,
    formatCcuLoc,
    formatPriceLoc,
  gameAltTitleLoc,
  gameConsLoc,
  gameGenresLoc,
  gameProsLoc,
  gameSummaryLoc,
  gameTitleLoc,
  gameVerdictLoc,
  genreShortLoc,
  regionNoteLoc,
} from "@/lib/i18n";
import { DealCtaButton } from "@/components/DealCtaButton";
import { WatchlistButton } from "@/components/WatchlistButton";
import { RankTrajectoryChart } from "@/components/RankTrajectoryChart";
import { GameShareTrigger } from "@/components/GameShareTrigger";
import { ScreenshotLightbox } from "@/components/ScreenshotLightbox";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cpu,
  ExternalLink,
  Flame,
  Gauge,
  HardDrive,
  MemoryStick,
  MonitorSmartphone,
  Scale,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [locale, detail] = await Promise.all([
    getServerLocale(),
    getGameDetailBySlug(slug),
  ]);
  if (!detail) return { title: "Game Not Found" };
  const { game, bestDeal } = detail;
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  // Metadata copy layer: developer name reads naturally per locale. zh uses
  // the raw field (usually Chinese name, e.g. 游戏科学); en shows it as-is
  // unless it contains CJK, then falls back to Game Science's known en name.
  const developerLoc = (dev: string) =>
    isEn && /[\u4e00-\u9fff]/.test(dev) ? dev.replace(/[\u4e00-\u9fff]/g, "").trim() || dev : dev;
  const developer = developerLoc(game.developer);
  const genres = isEn
    ? gameGenresLoc(game, locale).slice(0, 2).join(", ")
    : gameGenresLoc(game, locale).slice(0, 2).join("、");
  const lowPrice = bestDeal ? formatPrice(bestDeal.currentPrice) : isEn ? "not tracked" : "暂未追踪";
  // Plan A (docs/seo-title-description-redesign.md §4): plain name + purpose.
  // No platform labels in the sentence (「电脑评分」病句根因已除); platforms
  // live in description. titleZh is the single source — English-only games
  // (titleZh===titleEn) fall back to their English name naturally.
  const titleZh = game.titleZh || game.titleEn;
  return {
    // Bare title: layout template appends "| gamecharts" — never self-suffix.
    title: isEn
      ? `${game.titleEn} Ratings & All-Time Low`
      : `${titleZh}评分与史低价格`,
    description: isEn
      ? `${game.titleEn} is a ${genres} game developed by ${developer}. Metacritic ${game.metacritic}, ${game.steamPositivePct}% positive on Steam, all-time low ${lowPrice}. Compare scores across platforms, check system requirements and track prices from 6 stores.`
      : `《${titleZh}》是${developer}开发的${genres}游戏：Metacritic ${game.metacritic} 分、Steam 好评率 ${game.steamPositivePct}%、当前史低${lowPrice}。页面含多平台评分对比、配置要求与 6 家商店价格追踪。`,
    keywords: [
      `${titleZh} 评分`,
      `${titleZh} 史低`,
      `${titleZh} 值得买吗`,
      game.titleEn,
      game.developer,
      ...game.genresZhJson.slice(0, 3),
    ],
    alternates: {
      canonical: canonicalPath(`/games/${slug}`),
      languages: languageAlternates(`/games/${slug}`),
    },
    openGraph: {
      title: isEn
        ? `${game.titleEn} Ratings & All-Time Low | gamecharts`
        : `${titleZh}评分与史低价格 | gamecharts`,
      description: game.editorialVerdict,
      images: [jpgCover(game.coverImage)],
    },
  };
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [locale, detail] = await Promise.all([
    getServerLocale(),
    getGameDetailBySlug(slug),
  ]);
  if (!detail) notFound();

  const isEn = locale === "en";
  const { game, deals, bestDeal, standings, reviews, similarGames, intro, specs } = detail;
  const title = gameTitleLoc(game, locale);
  const altTitle = gameAltTitleLoc(game, locale);
  const jsonLd = buildVideoGameJsonLd(game, deals);
  const topStanding = standings[0];

  // FAQ for long-tail SEO (mirrors real search queries; also emitted as FAQPage JSON-LD)
  const faqItems = [
    {
      q: `${title} 好玩吗？值得买吗？`,
      a: `${title} Metacritic ${game.metacritic} 分、RAWG 社区评分 ${game.rawgRating.toFixed(2)}/5、Steam 好评率 ${game.steamPositivePct}%。${gameVerdictLoc(game, locale)}综合三线评分与编辑评测，${game.metacritic >= 85 ? "属于同类型中的上乘之作，值得入手" : "适合喜欢该类型的玩家按需入手"}。`,
    },
    {
      q: `${title} 多少钱？现在史低价格是多少？`,
      a: bestDeal
        ? `${title} 当前最低价 ${formatPriceLoc(bestDeal.currentPrice, locale)}（${bestDeal.storeName}${bestDeal.discountPct > 0 ? `，- ${bestDeal.discountPct}%` : ""}），史低记录为 ${formatPriceLoc(bestDeal.historicalLowPrice, locale)}。建议关注本页比价表或加入心愿单等史低。`
        : `${title} 暂未收录有效折扣信息，价格以各商店结算页为准。`,
    },
    {
      q: `${title} 配置要求高吗？`,
      a: specs
        ? `${title} PC 版最低配置要求 ${specs.minimum.os} / ${specs.minimum.cpu} / ${specs.minimum.gpu} / ${specs.minimum.ram}；${specs.recommended ? `1080p 60FPS 推荐配置为 ${specs.recommended.gpu} + ${specs.recommended.ram}。` : "无官方推荐配置数据。"}完整配置表见上方「配置要求」版块。`
        : `${title} 暂无 PC 配置需求数据，主机版（${game.platformsJson.map(getPlatformFullLabel).join("、")}）无配置门槛。`,
    },
    {
      q: `${title} 是哪个工作室做的？什么时候发售？`,
      a: `${title} 由 ${game.developer} 开发、${game.publisher} 发行，${game.releaseDate} 发售，登陆 ${game.platformsJson.map(getPlatformFullLabel).join("、")} 平台，参考通关时长约 ${game.playtimeHours} 小时。`,
    },
  ];
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-indigo-600">{isEn ? "Home" : "首页"}</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <Link href="/games" className="hover:text-indigo-600">{isEn ? "Games" : "游戏库"}</Link>
          {game.genresJson[0] && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
              <Link href={`/charts/genre/${game.genresJson[0]}`} className="hover:text-indigo-600">
                {genreShortLoc(game.genresJson[0], game.genresZhJson[0] ?? game.genresJson[0], locale)}
              </Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="truncate font-medium text-slate-800">{title}</span>
        </nav>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="relative aspect-[16/9] lg:col-span-5 lg:aspect-auto bg-slate-100">
                <img
                  src={game.coverImage}
                  alt={title}
                  fetchPriority="high"
                  decoding="async"
                  style={{ objectPosition: game.coverPosition }}
                  className="h-full max-h-[420px] w-full object-cover"
                />
              <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
                {game.isNewRelease && (
                  <Link href="/charts/new-100" className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white shadow">
                    {isEn ? "NEW · New 100" : "新游 · New 100"}
                  </Link>
                )}
                {game.isUpcoming && (
                  <Link href="/charts/upcoming" className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-white shadow">
                    {isEn ? "Upcoming" : "即将发售"}
                  </Link>
                )}
                {bestDeal?.isHistoricalLow && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow">
                    <Flame className="h-3 w-3" />
                    {isEn ? `All-Time Low -${bestDeal.discountPct}%` : `当前史低 -${bestDeal.discountPct}%`}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {game.genresJson.map((gSlug, idx) => (
                    <Link
                      key={gSlug}
                      href={`/charts/genre/${gSlug}`}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition"
                    >
                      {genreShortLoc(gSlug, game.genresZhJson[idx] ?? gSlug, locale)}
                    </Link>
                  ))}
                  {!isEn &&
                    game.tagsJson.map((tag) => (
                      <span key={tag} className="rounded-full border border-slate-200 px-2 py-0.5 text-[11px] text-slate-500">
                        #{tag}
                      </span>
                    ))}
                </div>

                <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  {title}
                  {altTitle && altTitle !== title ? (
                    <span className="ml-2 text-lg font-bold text-slate-500 sm:text-xl">{altTitle}</span>
                  ) : null}
                </h1>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-slate-500">
                    <span
                      className="relative inline-block whitespace-nowrap text-[15px] leading-none"
                      aria-hidden
                    >
                      <span className="text-slate-300">★★★★★</span>
                      <span
                        className="absolute inset-0 overflow-hidden text-amber-400"
                        style={{ width: `${((starValue(game) ?? 0) / 5) * 100}%` }}
                      >
                        ★★★★★
                      </span>
                    </span>
                    <span className="font-semibold text-slate-700 tabular-nums">
                      {game.rawgRating.toFixed(2)}
                    </span>
                    {(() => {
                      const rc = getReviewCount(game);
                      return rc ? (
                        <span className="text-xs text-slate-500">
                          {isEn
                            ? `${formatCcuLoc(rc.total, "en")} Steam reviews`
                            : `${formatCcuLoc(rc.total, "zh")} 条 Steam 评价`}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {isEn ? "Ratings, PC specs & all-time low price" : "评分 · 配置要求 · 史低价格"}
                        </span>
                      );
                    })()}
                  </p>

                <div className="mt-4 grid grid-cols-3 gap-3 sm:max-w-lg">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 tabular-nums">
                    <div className="text-[11px] font-semibold text-slate-500">Metacritic</div>
                    <div className="mt-0.5 text-2xl font-extrabold text-emerald-700">
                      {game.metacritic}
                      <span className="text-xs font-medium text-slate-400"> /100</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 tabular-nums">
                    <div className="text-[11px] font-semibold text-slate-500">
                      {isEn ? "Game Score" : "游戏评分"}
                    </div>
                    <div className="mt-0.5 text-2xl font-extrabold text-indigo-700">
                      {game.rawgRating.toFixed(2)}
                      <span className="text-xs font-medium text-slate-400"> /5</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 tabular-nums">
                    <div className="text-[11px] font-semibold text-slate-500">
                      {isEn ? "Steam Positive" : "Steam 好评率"}
                    </div>
                    <div className="mt-0.5 text-2xl font-extrabold text-slate-900">
                      {game.steamPositivePct}
                      <span className="text-xs font-medium text-slate-400">%</span>
                    </div>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-600 sm:grid-cols-3">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="tabular-nums">
                      {isEn ? `Released: ${game.releaseDate}` : `发售：${game.releaseDate}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {isEn ? `Dev: ${game.developer}` : `开发：${game.developer}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="tabular-nums">
                      {isEn ? `Playtime: ~${game.playtimeHours}h` : `参考时长：${game.playtimeHours}h`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="tabular-nums">
                      {isEn ? "Online: " : "在线："}
                      {formatCcuExactLoc(game.steamCcu, locale)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                    <span className="tabular-nums">
                      {isEn ? "30d Trend: " : "30天热度："}
                      {formatGrowth(game.growthRate30d)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-slate-400 shrink-0">{isEn ? "Platforms: " : "平台："}</span>
                    <span className="truncate font-medium text-slate-800">
                      {game.platformsJson.map(getPlatformLabel).join(" / ")}
                    </span>
                  </div>
                </dl>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
                <DealCtaButton deal={bestDeal} isUpcoming={game.isUpcoming} size="md" showStore />
                <WatchlistButton gameId={game.id} titleZh={game.titleZh} titleEn={game.titleEn} variant="pill" />
                <Link
                  href={`/tools/compare?a=${game.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition whitespace-nowrap"
                >
                  <Scale className="h-3.5 w-3.5 text-emerald-600" />
                  {isEn ? "Compare" : "加入对比"}
                </Link>
                <GameShareTrigger
                  data={{
                    slug: game.slug,
                    titleZh: game.titleZh,
                    titleEn: game.titleEn,
                    coverImage: game.coverImage,
                    chartTitle: topStanding
                      ? chartTitleLoc(topStanding.chart, locale)
                      : isEn
                      ? "Games Library"
                      : "全球游戏库",
                    rank: topStanding?.entry.rank ?? 1,
                    rankDelta: topStanding?.entry.rankDelta ?? 0,
                    isNewEntry: topStanding?.entry.isNewEntry ?? false,
                    metacritic: game.metacritic,
                    rawgRating: game.rawgRating,
                    bestPrice: bestDeal?.currentPrice ?? null,
                    discountPct: bestDeal?.discountPct ?? 0,
                    isHistoricalLow: bestDeal?.isHistoricalLow ?? false,
                    verdict: gameVerdictLoc(game, locale),
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {(game.screenshotsJson || []).length > 0 && (
          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {isEn ? "Gameplay Screenshots" : "游戏实况截图"}
              </h2>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {(game.screenshotsJson || []).length}
              </span>
            </div>
            <ScreenshotLightbox
              images={game.screenshotsJson}
              title={title}
              isEn={isEn}
            />
          </section>
        )}

        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <RankTrajectoryChart standings={standings} />

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {isEn
                    ? `${gameTitleLoc(game, locale)} — Editorial Overview & Verdict`
                    : `${gameTitleLoc(game, locale)}介绍与评测`}
                </h2>
                {intro && !isEn && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500">
                    基于 Steam 商店事实与站内追踪数据整理
                  </span>
                )}
              </div>
              <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-2.5 text-sm font-semibold text-indigo-950">
                {isEn ? "Bottom line: " : "一句话点评："}
                {gameVerdictLoc(game, locale)}
              </div>
              <p className="mt-3.5 text-sm leading-7 text-slate-700">
                {gameSummaryLoc(game, locale)}
              </p>

              {intro && !isEn && (
                <div className="mt-5 border-t border-slate-100 pt-5">
                  <div className="space-y-3 text-sm leading-7 text-slate-700">
                    {intro.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  {intro.facts.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {intro.facts.map((f) => (
                        <span
                          key={f}
                          className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                  {intro.reviews && intro.reviews.length > 0 && (
                    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                      <h3 className="text-xs font-bold text-slate-500 mb-3">
                        {isEn ? "Player Reviews" : "Steam 玩家评价"}
                        <span className="ml-2 font-normal text-slate-400">
                          {isEn ? "excerpted from Steam Community" : "摘自 Steam 社区，保留原文"}
                        </span>
                      </h3>
                      <div className="space-y-3">
                        {intro.reviews.map((r, i) => (
                          <div key={i} className="rounded-lg bg-white px-3.5 py-3 text-sm">
                            <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-slate-500">
                              <span className="font-semibold text-slate-700">{r.author}</span>
                              {r.hours != null && <span>{r.hours} 小时</span>}
                              <span
                                className={
                                  r.recommended
                                    ? "rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700"
                                    : "rounded bg-rose-50 px-1.5 py-0.5 text-rose-700"
                                }
                              >
                                {r.recommended ? "推荐" : "不推荐"}
                              </span>
                              {r.helpful > 0 && <span>{r.helpful} 人觉得有价值</span>}
                            </div>
                            <p className="mt-1.5 whitespace-pre-line leading-6 text-slate-700">{r.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4">
                  <h3 className="text-xs font-bold text-emerald-800 mb-2">
                    {isEn ? "Highlights" : "核心亮点"}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {gameProsLoc(game, locale).map((pro) => (
                      <li key={pro} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>{pro}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-4">
                  <h3 className="text-xs font-bold text-amber-800 mb-2">
                    {isEn ? "Before You Buy" : "入手前须知"}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {gameConsLoc(game, locale).map((con) => (
                      <li key={con} className="flex items-start gap-1.5">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <span>{con}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* PC system requirements: min / recommended */}
            {specs && (
              <section className="mt-10">
                <div className="mb-4 flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {isEn ? "System Requirements" : "配置要求"}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                    {isEn ? "PC" : "PC 版"}
                  </span>
                </div>
                <div className={`grid gap-4 ${specs.recommended ? "md:grid-cols-2" : ""}`}>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                    <div className="mb-3 flex items-center gap-1.5">
                      <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700">
                        {isEn ? "Minimum" : "最低配置"}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {isEn ? "1080p / 30 FPS baseline" : "1080p / 30 FPS 基准"}
                      </span>
                    </div>
                    <SpecList entry={specs.minimum} isEn={isEn} />
                  </div>
                  {specs.recommended && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                      <div className="mb-3 flex items-center gap-1.5">
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                          {isEn ? "Best Configuration" : "最佳配置"}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {isEn ? "1080p / 60 FPS" : "1080p / 60 FPS"}
                        </span>
                      </div>
                      <SpecList entry={specs.recommended} isEn={isEn} />
                    </div>
                  )}
                </div>
                <p className="mt-3 text-[11px] leading-5 text-slate-400">
                  {isEn
                    ? "Requirements are indicative and may change with game updates. Performance varies by driver and background load."
                    : "配置信息为厂商公布口径，随版本更新可能调整；实际帧数受驱动版本与后台负载影响。"}
                </p>
              </section>
            )}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                  <Tag className="h-4 w-4 text-rose-600" />
                  {isEn ? "Price Comparison" : "多商店比价"}
                </h2>
                {bestDeal && (
                  <span className="text-[11px] font-semibold text-rose-600 tabular-nums">
                    {isEn ? "All-time low " : "史低记录 "}
                    {formatPriceLoc(bestDeal.historicalLowPrice, locale)}
                  </span>
                )}
              </div>

              <div className="mt-3.5 space-y-2.5">
                {deals.map((deal) => {
                  const info = getStoreInfo(deal.storeSlug);
                  return (
                    <div
                      key={deal.id}
                      className={`rounded-xl border p-3 transition ${
                        deal.isHistoricalLow
                          ? "border-rose-200 bg-rose-50/40"
                          : "border-slate-200/80 bg-slate-50/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Link href={`/deals/${deal.storeSlug}`} className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${info.badgeClass}`}>
                              {deal.storeName}
                            </Link>
                            {deal.isHistoricalLow && (
                              <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {isEn ? "LOW" : "史低"}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500">
                            {deal.drm} · {regionNoteLoc(deal.regionNote, locale)}
                          </div>
                        </div>

                        <div className="text-right tabular-nums">
                          <div className="text-lg font-extrabold leading-none text-slate-900">
                            {formatPriceLoc(deal.currentPrice, locale)}
                          </div>
                          {deal.discountPct > 0 && (
                            <div className="mt-1 text-[10px]">
                              <s className="text-slate-400 mr-1">{formatPriceLoc(deal.originalPrice, locale)}</s>
                              <span className="font-bold text-rose-600">-{deal.discountPct}%</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                        <span>
                          {deal.expiresAt
                            ? isEn
                              ? `Ends ~${deal.expiresAt}`
                              : `优惠约至 ${deal.expiresAt}`
                            : isEn
                            ? "Standard price"
                            : "常态零售价"}
                        </span>
                          <a
                          href={deal.affiliateUrl || storeSearchUrl(deal.storeSlug, title)}
                          target="_blank"
                          rel="sponsored noopener noreferrer"
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
                            deal.isHistoricalLow
                              ? "bg-rose-600 hover:bg-rose-700"
                              : "bg-slate-900 hover:bg-slate-800"
                          }`}
                        >
                          {isEn ? "Buy Now" : "前往购买"}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-[10px] leading-4 text-slate-400">
                {isEn
                  ? "* Affiliate links may earn a small commission at no extra cost to you. Verify DRM & region before checkout."
                  : "* 购买链接含联盟追踪参数，不会增加您的购入成本。实际价格与区服限制请以商店结算页为准。"}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900 mb-3">
                {isEn ? "Official Stores" : "官方商店"}
              </h2>
              {deals.length === 0 && (
                <p className="mb-3 text-xs leading-5 text-slate-500">
                  {isEn
                    ? "No price snapshot indexed for this title yet — jump to an official store below to check the current price."
                    : "本作暂未收录价格快照——通过下方官方商店直达链接查询实时价格。"}
                </p>
              )}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {officialStoreLinks(game.platformsJson, game.titleEn).map((s) => (
                  <a
                    key={s.name}
                    href={s.url}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                  >
                    <span className="flex items-center gap-2">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${s.badgeClass}`}>{s.name}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-medium text-indigo-600">
                      {isEn ? "Visit store" : "进入商店"}
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </a>
                ))}
              </div>
              <p className="mt-2.5 text-[10px] leading-4 text-slate-400">
                {isEn
                  ? "Links go to official store search for this title. Availability varies by region."
                  : "链接指向各官方商店的本作搜索页，商品 availability 因区服而异。"}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900 mb-3.5">
                {isEn ? "Score Breakdown" : "六维素质细项"}
              </h2>
              <div className="space-y-3">
                {RADAR_LABELS_LOC.map((item) => {
                  const score = game.scoresRadarJson[item.key];
                  return (
                    <div key={item.key}>
                      <div className="mb-1 flex items-center justify-between text-xs tabular-nums">
                        <span className="font-medium text-slate-600">
                          {isEn ? item.en : item.zh}
                        </span>
                        <span className="font-bold text-slate-900">{score}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            score >= 92 ? "bg-emerald-500" : score >= 84 ? "bg-indigo-600" : "bg-amber-500"
                          }`}
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs text-xs">
              <h2 className="text-sm font-bold text-slate-900 mb-3">
                {isEn ? "Fact Sheet" : "基础档案"}
              </h2>
              <dl className="space-y-2.5 divide-y divide-slate-100">
                <div className="flex justify-between gap-2 pt-1 first:pt-0">
                  <dt className="text-slate-500">{isEn ? "Publisher" : "发行商"}</dt>
                  <dd className="font-semibold text-slate-800 text-right">{game.publisher}</dd>
                </div>
                <div className="flex justify-between gap-2 pt-2.5">
                  <dt className="text-slate-500">{isEn ? "Developer" : "开发商"}</dt>
                  <dd className="font-semibold text-slate-800 text-right">{game.developer}</dd>
                </div>
                <div className="flex justify-between gap-2 pt-2.5">
                  <dt className="text-slate-500">{isEn ? "24h Steam Peak" : "24h Steam 峰值"}</dt>
                  <dd className="font-semibold text-slate-800 tabular-nums">
                    {formatCcuExactLoc(game.steamPeak24h, locale)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 pt-2.5">
                  <dt className="text-slate-500">{isEn ? "Followers" : "站内关注度"}</dt>
                  <dd className="font-semibold text-slate-800 tabular-nums">
                    {game.wishlistCount.toLocaleString(isEn ? "en-US" : "zh-CN")}
                  </dd>
                </div>
                <div className="pt-2.5">
                  <dt className="text-slate-500 mb-1.5">{isEn ? "Platforms" : "登陆平台"}</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {game.platformsJson.map((p) => (
                      <Link
                        key={p}
                        href={`/charts/platform/${p}`}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        {getPlatformFullLabel(p)}
                      </Link>
                    ))}
                  </dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>

        <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
          <h2 className="text-lg font-extrabold text-slate-900">
            {isEn ? `FAQ about ${title}` : `${title} 常见问题`}
          </h2>
          <div className="mt-4 space-y-4">
            {faqItems.map((f) => (
              <div key={f.q} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                <h3 className="text-sm font-bold text-slate-800">{f.q}</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {isEn ? "Similar Highly Rated Games" : "相似高分游戏推荐"}
              </h2>
              <p className="text-xs text-slate-500">
                {isEn ? "Matched automatically by overlapping genres and tags" : "基于共同题材与社区标签自动匹配"}
              </p>
            </div>
            <Link
              href={`/tools/compare?a=${game.slug}&b=${similarGames[0]?.slug ?? ""}`}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              {isEn ? "Compare top match →" : "一键发起对比 →"}
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similarGames.map((sim) => (
              <Link
                key={sim.id}
                href={`/games/${sim.slug}`}
                className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs transition hover:border-indigo-200 hover:shadow-sm"
              >
                <img src={sim.coverImage} alt={gameTitleLoc(sim, locale)} className="h-16 w-24 shrink-0 rounded-lg object-cover border border-slate-100" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <h3 className="truncate text-sm font-bold text-slate-900 group-hover:text-indigo-600">
                      {gameTitleLoc(sim, locale)}
                    </h3>
                    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${getScoreBadgeClasses(sim.metacritic)}`}>
                      {sim.metacritic}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {gameGenresLoc(sim, locale).join(" / ")}
                  </p>
                  {sim.bestDeal && (
                    <div className="mt-1 text-xs font-bold text-rose-600 tabular-nums">
                      {sim.bestDeal.isHistoricalLow
                        ? isEn
                          ? "Low "
                          : "史低 "
                        : isEn
                        ? "From "
                        : "低至 "}
                      {formatPriceLoc(sim.bestDeal.currentPrice, locale)}
                      {sim.bestDeal.discountPct > 0 && (
                        <span className="ml-1 text-[10px]">-{sim.bestDeal.discountPct}%</span>
                      )}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
