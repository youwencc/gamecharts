"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { Deal, Game } from "@/db/schema";
import type { GameWithBestDeal } from "@/lib/queries";
import { getScoreBadgeClasses } from "@/lib/constants";
import { formatPriceLoc, gameGenresLoc, gameTitleLoc } from "@/lib/i18n";
import { DealCtaButton } from "./DealCtaButton";
import { useApp } from "./AppProvider";
import { BellRing, Check, Heart, Trash2 } from "lucide-react";

interface WatchlistEntry {
  id: number;
  gameId: number;
  targetPrice: number | null;
  game: Game;
  bestDeal: Deal | null;
}

const TARGET_PRICE_KEY = "gamecharts:target-prices";

function readTargetPrices(): Record<string, number> {
  try {
    const raw = localStorage.getItem(TARGET_PRICE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function persistTargetPrices(map: Record<string, number>) {
  try {
    localStorage.setItem(TARGET_PRICE_KEY, JSON.stringify(map));
  } catch {
    // storage unavailable — keep in-memory only
  }
}

export function WatchlistClient({ allGames }: { allGames: GameWithBestDeal[] }) {
  const { locale, user, openAuthModal, watchlistIds, removeWatchlistId, notify } = useApp();
  const isEn = locale === "en";
  const [items, setItems] = useState<WatchlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<number, string>>({});

  useEffect(() => {
    // Static build: watchlist lives in localStorage (AppProvider), games come
    // from the build-time catalog — no API involved.
    const stored = readTargetPrices();
    const rows: WatchlistEntry[] = allGames
      .filter((g) => watchlistIds.has(g.id))
      .map((g) => ({
        id: g.id,
        gameId: g.id,
        targetPrice: stored[g.id] ?? null,
        game: g,
        bestDeal: g.bestDeal,
      }));
    setItems(rows);
    const map: Record<number, string> = {};
    for (const r of rows) {
      map[r.gameId] = r.targetPrice !== null ? String(r.targetPrice) : "";
    }
    setDrafts(map);
    setLoading(false);
  }, [allGames, watchlistIds]);

  const saveTarget = async (gameId: number) => {
    const raw = (drafts[gameId] || "").trim();
    const targetPrice = raw === "" ? null : Math.max(0, Math.min(2000, Math.round(Number(raw))));
    if (raw !== "" && Number.isNaN(targetPrice)) return;
    const map = readTargetPrices();
    if (targetPrice === null) delete map[gameId];
    else map[gameId] = targetPrice;
    persistTargetPrices(map);
    setItems((prev) =>
      prev.map((it) => (it.gameId === gameId ? { ...it, targetPrice } : it))
    );
    notify(
      targetPrice !== null
        ? isEn
          ? `Target price alert set to ¥${targetPrice}`
          : `已设置目标提醒价 ¥${targetPrice}`
        : isEn
        ? "Cleared target price alert"
        : "已清除目标提醒价"
    );
  };

  const removeItem = (gameId: number, title: string) => {
    setItems((prev) => prev.filter((it) => it.gameId !== gameId));
    removeWatchlistId(gameId);
    notify(isEn ? `Removed from watchlist: ${title}` : `已移出心愿单：《${title}》`, "info");
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center px-4">
          <Heart className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-800">
            {isEn ? "Your watchlist is empty" : "心愿单还是空的"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {isEn
              ? "Tap the heart button on any chart row, game card, or deal to track prices and set target alerts."
              : "在任意榜单、游戏卡或史低表中点击小红心，即可跟踪价格变化并设置心理目标价。"}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <Link href="/charts/new-100" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
              {isEn ? "Explore New 100" : "逛逛新游 100"}
            </Link>
            <Link href="/deals/today" className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              {isEn ? "Today's Lows" : "看今日史低"}
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((entry) => {
            const { game, bestDeal, targetPrice } = entry;
            const title = gameTitleLoc(game, locale);
            const current = bestDeal?.currentPrice ?? null;
            const hitTarget = targetPrice !== null && current !== null && current <= targetPrice;

            return (
              <div
                key={entry.id}
                className={`flex flex-col gap-4 rounded-2xl border bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between ${
                  hitTarget ? "border-emerald-300 ring-1 ring-emerald-200" : "border-slate-200"
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Link href={`/games/${game.slug}`} className="shrink-0">
                    <img src={game.coverImage} alt={title} className="h-16 w-28 rounded-xl object-cover border border-slate-200" />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/games/${game.slug}`} className="truncate text-base font-bold text-slate-900 hover:text-indigo-600">
                        {title}
                      </Link>
                      <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${getScoreBadgeClasses(game.metacritic)}`}>
                        MC {game.metacritic}
                      </span>
                      {hitTarget && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                          <BellRing className="h-3 w-3" />
                          {isEn ? "Target Hit!" : "已达目标价！"}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {gameGenresLoc(game, locale).join(" / ")} · {game.releaseDate}
                      {bestDeal
                        ? isEn
                          ? ` · Best: ${bestDeal.storeName} ${formatPriceLoc(bestDeal.currentPrice, "en")}`
                          : ` · 当前最低：${bestDeal.storeName} ${formatPriceLoc(bestDeal.currentPrice, "zh")}`
                        : ""}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:justify-end shrink-0">
                  <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
                    <span className="text-[11px] text-slate-500">
                      {isEn ? "Target ¥" : "目标价 ¥"}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={2000}
                      value={drafts[game.id] ?? ""}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [game.id]: e.target.value }))}
                      placeholder="150"
                      className="w-16 bg-white rounded border border-slate-200 px-1.5 py-0.5 text-xs font-semibold tabular-nums focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => saveTarget(game.id)}
                      title={isEn ? "Save target" : "保存目标价"}
                      className="inline-flex h-6 w-6 items-center justify-center rounded bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <DealCtaButton deal={bestDeal} isUpcoming={game.isUpcoming} />

                  <button
                    type="button"
                    onClick={() => removeItem(game.id, title)}
                    title={isEn ? "Remove" : "移出心愿单"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
