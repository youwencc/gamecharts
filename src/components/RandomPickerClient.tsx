"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { GameWithBestDeal } from "@/lib/queries";
import { GENRES, PLATFORMS, getPlatformLabel, getScoreBadgeClasses } from "@/lib/constants";
import {
  formatCcuLoc,
  formatPriceLoc,
  gameAltTitleLoc,
  gameGenresLoc,
  gameSummaryLoc,
  gameTitleLoc,
  gameVerdictLoc,
  genreLabelLoc,
} from "@/lib/i18n";
import { DealCtaButton } from "./DealCtaButton";
import { WatchlistButton } from "./WatchlistButton";
import { useApp } from "./AppProvider";
import { ArrowRight, Clock, Copy, Dices, RotateCcw, Sparkles, Users } from "lucide-react";

export function RandomPickerClient({
  initialGame,
  pool,
}: {
  initialGame: GameWithBestDeal | null;
  pool: GameWithBestDeal[];
}) {
  const { locale, notify } = useApp();
  const isEn = locale === "en";
  const [platform, setPlatform] = useState("all");
  const [genre, setGenre] = useState("all");
  const [maxPrice, setMaxPrice] = useState(400);
  const [minScore, setMinScore] = useState(82);
  const [atlOnly, setAtlOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(false);

  const [picked, setPicked] = useState<GameWithBestDeal | null>(initialGame);
  const [matchedCount, setMatchedCount] = useState<number | null>(null);
  const [history, setHistory] = useState<GameWithBestDeal[]>(initialGame ? [initialGame] : []);
  const [rolling, setRolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roll = async () => {
    setError(null);
    setRolling(true);
    const excludeSlugs = new Set(history.slice(0, 8).map((g) => g.slug));
    try {
      // Static build: filter the build-time pool client-side (no API).
      await new Promise((r) => setTimeout(r, 420));
      const matched = pool.filter((g) => {
        if (excludeSlugs.has(g.slug)) return false;
        if (platform !== "all" && !g.platformsJson.includes(platform)) return false;
        if (genre !== "all" && !g.genresJson.includes(genre)) return false;
        const price = g.bestDeal?.currentPrice ?? null;
        if (price !== null && price > maxPrice) return false;
        const score = g.metacritic ?? 0;
        if (score < minScore) return false;
        if (atlOnly && !(g.bestDeal && g.bestDeal.isHistoricalLow)) return false;
        if (newOnly && !g.isNewRelease) return false;
        return true;
      });
      if (matched.length === 0) {
        setError(
          isEn
            ? "No games match those filters. Try widening your budget or minimum score."
            : "暂无符合条件的游戏，放宽预算或评分线再试试"
        );
        setMatchedCount(0);
        return;
      }
      const game = matched[Math.floor(Math.random() * matched.length)];
      setPicked(game);
      setMatchedCount(matched.length);
      setHistory((prev) => [game, ...prev.filter((x) => x.slug !== game.slug)].slice(0, 8));
    } catch {
      setError(isEn ? "Failed to roll. Please try again." : "抽取失败，请重试");
    } finally {
      setRolling(false);
    }
  };

  const sharePick = async () => {
    if (!picked) return;
    const price = picked.bestDeal
      ? isEn
        ? ` (from ${formatPriceLoc(picked.bestDeal.currentPrice, "en")})`
        : `（最低 ${formatPriceLoc(picked.bestDeal.currentPrice, "zh")}）`
      : "";
    const text = isEn
      ? `What to play tonight? gamecharts.cc rolled ${picked.titleEn} — MC ${picked.metacritic}${price}!`
      : `今晚玩什么？我在 gamecharts.cc 随机摇到了《${picked.titleZh}》MC ${picked.metacritic}${price} —— ${picked.editorialVerdict}`;
    try {
      await navigator.clipboard.writeText(text);
      notify(isEn ? "Copied roll result!" : "已复制分享文案，发给好友一起开黑吧！");
    } catch {
      notify(isEn ? "Please copy manually" : "复制失败，请手动复制", "info");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            {isEn ? "Filter Tonight's Pool" : "设定今晚口味"}
          </h2>
          <button
            type="button"
            onClick={() => {
              setPlatform("all");
              setGenre("all");
              setMaxPrice(400);
              setMinScore(82);
              setAtlOnly(false);
              setNewOnly(false);
              setError(null);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600"
          >
            <RotateCcw className="h-3 w-3" />
            {isEn ? "Reset" : "重置"}
          </button>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            {isEn ? "Platform" : "游玩平台"}
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setPlatform("all")}
              className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                platform === "all"
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {isEn ? "Any" : "不限"}
            </button>
            {PLATFORMS.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => setPlatform(p.slug)}
                className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                  platform === p.slug
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {p.short}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            {isEn ? "Genre" : "偏好类型"}
          </label>
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="all">{isEn ? "All Genres" : "全部类型随机"}</option>
            {GENRES.map((g) => (
              <option key={g.slug} value={g.slug}>{genreLabelLoc(g.slug, g.label, locale)}</option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">{isEn ? "Max Budget" : "预算上限"}</span>
            <span className="font-bold text-rose-600 tabular-nums">
              {maxPrice >= 500 ? (isEn ? "No limit" : "不限预算") : `≤ ¥${maxPrice}`}
            </span>
          </div>
          <input
            type="range"
            min={40}
            max={500}
            step={20}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">
              {isEn ? "Min Metacritic" : "最低 Metacritic 评分"}
            </span>
            <span className="font-bold text-emerald-700 tabular-nums">{minScore}+</span>
          </div>
          <input
            type="range"
            min={75}
            max={94}
            step={1}
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="w-full accent-emerald-600"
          />
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={atlOnly}
              onChange={(e) => setAtlOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-rose-600"
            />
            {isEn ? "All-Time Lows only" : "仅抽取正在「历史最低价」的作品"}
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={newOnly}
              onChange={(e) => setNewOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
            />
            {isEn ? "90-Day New Releases only" : "仅抽取近 90 天发售的新游黑马"}
          </label>
        </div>

        <button
          type="button"
          onClick={roll}
          disabled={rolling}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-70"
        >
          <Dices className={`h-4 w-4 ${rolling ? "animate-spin" : ""}`} />
          {rolling
            ? isEn
              ? "Rolling..."
              : "正在命运抽签..."
            : isEn
            ? "Roll a Random Game"
            : "摇一款今晚玩的游戏"}
        </button>

        {matchedCount !== null && matchedCount > 0 && (
          <p className="text-center text-[11px] text-slate-500 tabular-nums">
            {isEn ? (
              <>
                <strong>{matchedCount}</strong> matching titles in pool
              </>
            ) : (
              <>
                当前奖池共有 <strong>{matchedCount}</strong> 款高分匹配作品
              </>
            )}
          </p>
        )}
      </aside>

      <div className="lg:col-span-8 space-y-5">
        {error ? (
          <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Dices className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">{error}</p>
            <button
              type="button"
              onClick={() => {
                setMaxPrice(500);
                setMinScore(80);
                setGenre("all");
                setPlatform("all");
                setAtlOnly(false);
                setNewOnly(false);
                setError(null);
              }}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {isEn ? "Reset Filters" : "放宽全部条件重试"}
            </button>
          </div>
        ) : picked ? (
          <div
            className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-opacity duration-200 ${
              rolling ? "opacity-55 scale-[0.99]" : "opacity-100 scale-100"
            }`}
          >
            <div className="relative aspect-[16/9] max-h-[340px] w-full overflow-hidden bg-slate-900">
              <img
                src={picked.coverImage}
                alt={gameTitleLoc(picked, locale)}
                style={{ objectPosition: picked.coverPosition }}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
              <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600/95 px-3 py-1 text-xs font-bold text-white shadow">
                <Sparkles className="h-3.5 w-3.5" />
                {isEn ? "Tonight's Pick" : "今晚为你选中"}
              </div>
              <div className="absolute right-4 top-4">
                <WatchlistButton
                  gameId={picked.id}
                  titleZh={picked.titleZh}
                  titleEn={picked.titleEn}
                  variant="overlay"
                />
              </div>
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                <div className="min-w-0 text-white">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-indigo-200">
                    <span>{picked.releaseDate}</span>
                    <span>·</span>
                    <span>{picked.developer}</span>
                    <span>·</span>
                    <span>{picked.platformsJson.map(getPlatformLabel).join(" / ")}</span>
                  </div>
                  <h2 className="mt-1 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {gameTitleLoc(picked, locale)}
                  </h2>
                  <p className="truncate text-xs text-slate-300">
                    {gameAltTitleLoc(picked, locale)}
                  </p>
                </div>
                <div className="shrink-0 text-center rounded-xl bg-white/95 px-3.5 py-2 shadow tabular-nums">
                  <div className="text-[10px] font-bold uppercase text-slate-500">MC</div>
                  <div className="text-2xl font-extrabold leading-none text-emerald-700">
                    {picked.metacritic}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                {gameGenresLoc(picked, locale).map((g) => (
                  <span key={g} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {g}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 ml-auto tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {isEn ? `~${picked.playtimeHours}h playtime` : `约 ${picked.playtimeHours} 小时流程`}
                </span>
                {picked.steamCcu > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {formatCcuLoc(picked.steamCcu, locale)} {isEn ? "online" : "在线"}
                  </span>
                )}
              </div>

              <div className="mt-4 rounded-xl bg-indigo-50/70 border border-indigo-100 px-4 py-3 text-sm font-semibold text-indigo-950">
                {isEn ? "Why play it: " : "编辑推荐理由："}
                {gameVerdictLoc(picked, locale)}
              </div>
              <p className="mt-3 text-xs leading-6 text-slate-600">
                {gameSummaryLoc(picked, locale)}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/games/${picked.slug}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {isEn ? "Full Details & Deals" : "查看完整详情与比价"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={sharePick}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {isEn ? "Share Pick" : "晒出抽签结果"}
                  </button>
                </div>
                <DealCtaButton deal={picked.bestDeal} size="md" showStore />
              </div>
            </div>
          </div>
        ) : null}

        {history.length > 1 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              {isEn ? "Recent Rolls" : "本次抽签记录"}
            </h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {history.slice(0, 4).map((g) => (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => setPicked(g)}
                  className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                    picked?.slug === g.slug
                      ? "border-indigo-400 bg-indigo-50/50"
                      : "border-slate-100 hover:border-slate-200"
                  }`}
                >
                  <img
                    src={g.coverImage}
                    alt={gameTitleLoc(g, locale)}
                    className="h-9 w-12 rounded object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-800">
                      {gameTitleLoc(g, locale)}
                    </div>
                    <span
                      className={`inline-block mt-0.5 rounded px-1 text-[10px] font-bold tabular-nums ${getScoreBadgeClasses(
                        g.metacritic
                      )}`}
                    >
                      {g.metacritic}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
