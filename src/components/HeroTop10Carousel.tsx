"use client";

import React, { useRef } from "react";
import Link from "next/link";
import type { ChartEntryWithGame } from "@/lib/queries";
import { DealCtaButton } from "./DealCtaButton";
import { WatchlistButton } from "./WatchlistButton";
import { TrendBadge } from "./TrendBadge";
import { useApp } from "./AppProvider";
import { getScoreBadgeClasses } from "@/lib/constants";
import {
  formatCcuLoc,
  gameGenresLoc,
  gameTitleLoc,
  gameVerdictLoc,
} from "@/lib/i18n";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";

export function HeroTop10Carousel({ entries }: { entries: ChartEntryWithGame[] }) {
  const { locale } = useApp();
  const isEn = locale === "en";
  const scrollRef = useRef<HTMLDivElement>(null);

  const slide = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(300, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: dir * distance, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            {isEn ? "This Week's Global Top 10" : "本周全球 Top 10 焦点榜"}
          </h2>
          <span className="hidden sm:inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
            {isEn ? "RAWG × Metacritic × Steam Weighted" : "RAWG × Metacritic × Steam 综合加权"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/charts/top-100"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap mr-1"
          >
            {isEn ? "Full Top 100 →" : "完整 Top 100 →"}
          </Link>
          <button
            type="button"
            onClick={() => slide(-1)}
            aria-label={isEn ? "Scroll left" : "向左滑动榜单卡片"}
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => slide(1)}
            aria-label={isEn ? "Scroll right" : "向右滑动榜单卡片"}
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 pt-0.5 scroll-smooth"
      >
        {entries.map((entry, ei) => {
          const { game, bestDeal } = entry;
          const title = gameTitleLoc(game, locale);
          const rankTone =
            entry.rank === 1
              ? "bg-amber-500 text-white"
              : entry.rank === 2
              ? "bg-slate-700 text-white"
              : entry.rank === 3
              ? "bg-orange-600 text-white"
              : "bg-slate-900/85 text-white";

          return (
            <article
              key={entry.id}
              className="group relative flex w-[272px] sm:w-[292px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <Link href={`/games/${game.slug}`} className="relative block aspect-[16/9] w-full overflow-hidden bg-slate-100">
                <img
                  src={game.coverImage}
                  alt={title}
                  loading={ei === 0 ? "eager" : "lazy"}
                  fetchPriority={ei === 0 ? "high" : undefined}
                  style={{ objectPosition: game.coverPosition }}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/20" />
                <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                  <span
                    className={`inline-flex h-6 min-w-[28px] items-center justify-center rounded-md px-1.5 text-xs font-extrabold tabular-nums shadow-sm ${rankTone}`}
                  >
                    #{entry.rank}
                  </span>
                  {game.isNewRelease && (
                    <span className="rounded-md bg-indigo-600/95 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                      {isEn ? "NEW" : "新游"}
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
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-medium text-white/95 tabular-nums">
                  <span className="inline-flex items-center gap-1 rounded bg-slate-950/60 px-1.5 py-0.5 backdrop-blur-xs">
                    <Users className="h-3 w-3 text-emerald-300" />
                    {formatCcuLoc(game.steamCcu, locale)} {isEn ? "online" : "在线"}
                  </span>
                  <span className="rounded bg-slate-950/60 px-1.5 py-0.5 backdrop-blur-xs">
                    RAWG {game.rawgRating.toFixed(2)}
                  </span>
                </div>
              </Link>

              <div className="flex flex-1 flex-col p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/games/${game.slug}`} className="min-w-0 flex-1">
                    <h3 className="truncate text-[15px] font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {title}
                    </h3>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {gameGenresLoc(game, locale).slice(0, 3).join(" · ")}
                    </p>
                  </Link>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-extrabold tabular-nums ${getScoreBadgeClasses(
                      game.metacritic
                    )}`}
                    title="Metacritic"
                  >
                    {game.metacritic}
                  </span>
                </div>

                <p className="mt-2 line-clamp-1 text-xs text-slate-600">
                  {gameVerdictLoc(game, locale)}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <TrendBadge delta={entry.rankDelta} isNewEntry={entry.isNewEntry} compact />
                  <DealCtaButton deal={bestDeal} isUpcoming={game.isUpcoming} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
