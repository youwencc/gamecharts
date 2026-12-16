"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { GameWithBestDeal } from "@/lib/queries";
import { formatGrowth, getPlatformLabel } from "@/lib/constants";
import {
  RADAR_LABELS_LOC,
  formatCcuLoc,
  formatPriceLoc,
  gameGenresLoc,
  gameProsLoc,
  gameTitleLoc,
  gameVerdictLoc,
} from "@/lib/i18n";
import { DealCtaButton } from "./DealCtaButton";
import { useApp } from "./AppProvider";
import { ArrowLeftRight, CheckCircle2, Copy, Quote, Trophy } from "lucide-react";

const HOT_PAIRS = [
  {
    labelZh: "黑神话 vs 黄金树幽影",
    labelEn: "Wukong vs Shadow of the Erdtree",
    a: "black-myth-wukong",
    b: "elden-ring-shadow-of-the-erdtree",
  },
  {
    labelZh: "丝之歌 vs 哈迪斯 II",
    labelEn: "Silksong vs Hades II",
    a: "hollow-knight-silksong",
    b: "hades-ii",
  },
  {
    labelZh: "33号远征队 vs 博德之门 3",
    labelEn: "Expedition 33 vs Baldur's Gate 3",
    a: "clair-obscur-expedition-33",
    b: "baldurs-gate-3",
  },
  {
    labelZh: "怪猎荒野 vs 赛博朋克 2077",
    labelEn: "MH Wilds vs Cyberpunk 2077",
    a: "monster-hunter-wilds",
    b: "cyberpunk-2077-phantom-liberty",
  },
];

interface CompareToolClientProps {
  allGames: GameWithBestDeal[];
  initialSlugA: string | null;
  initialSlugB: string | null;
}

export function CompareToolClient({
  allGames,
  initialSlugA,
  initialSlugB,
}: CompareToolClientProps) {
  const router = useRouter();
  const { locale, notify } = useApp();
  const isEn = locale === "en";
  // Static build: initial A/B come from the ?a=&b= URL params, read client-side.
  const [slugA, setSlugA] = useState(initialSlugA ?? "black-myth-wukong");
  const [slugB, setSlugB] = useState(initialSlugB ?? "elden-ring-shadow-of-the-erdtree");

  const gameA = useMemo(
    () => allGames.find((g) => g.slug === slugA) ?? allGames[0],
    [allGames, slugA]
  );
  const gameB = useMemo(
    () => allGames.find((g) => g.slug === slugB) ?? allGames[1] ?? allGames[0],
    [allGames, slugB]
  );

  const syncPair = (nextA: string, nextB: string) => {
    setSlugA(nextA);
    setSlugB(nextB);
    router.replace(
      `/tools/compare?a=${encodeURIComponent(nextA)}&b=${encodeURIComponent(nextB)}`,
      { scroll: false }
    );
  };

  if (!gameA || !gameB) return null;

  const titleA = gameTitleLoc(gameA, locale);
  const titleB = gameTitleLoc(gameB, locale);
  const priceA = gameA.bestDeal?.currentPrice ?? null;
  const priceB = gameB.bestDeal?.currentPrice ?? null;

  const verdict = (() => {
    const scoreWinner = gameA.metacritic >= gameB.metacritic ? gameA : gameB;
    const cheaper =
      priceA !== null && priceB !== null ? (priceA <= priceB ? gameA : gameB) : null;
    const hotter = gameA.steamCcu >= gameB.steamCcu ? gameA : gameB;
    if (isEn) {
      return `${scoreWinner.titleEn} leads in overall critical acclaim (MC ${scoreWinner.metacritic} / RAWG ${scoreWinner.rawgRating.toFixed(
        2
      )}). ${
        cheaper
          ? `${cheaper.titleEn} currently offers the lower entry price (${formatPriceLoc(
              cheaper.id === gameA.id ? priceA : priceB,
              "en"
            )}). `
          : ""
      }${
        hotter.steamCcu > 0
          ? `${hotter.titleEn} commands stronger live Steam activity (${formatCcuLoc(
              hotter.steamCcu,
              "en"
            )} online).`
          : ""
      } Pick ${gameA.titleEn} for ${gameGenresLoc(gameA, "en").slice(0, 2).join(" / ")}, or ${
        gameB.titleEn
      } for ${gameGenresLoc(gameB, "en").slice(0, 2).join(" / ")}.`;
    }
    return `综合媒体评分由《${scoreWinner.titleZh}》领先（MC ${scoreWinner.metacritic} / RAWG ${scoreWinner.rawgRating.toFixed(
      2
    )}）；${
      cheaper
        ? `当前价格门槛更低的是《${cheaper.titleZh}》（最低 ${formatPriceLoc(
            cheaper.id === gameA.id ? priceA : priceB,
            "zh"
          )}）；`
        : ""
    }${
      hotter.steamCcu > 0
        ? `社区即时在线人数则以《${hotter.titleZh}》占优（${formatCcuLoc(hotter.steamCcu, "zh")} 在线）。`
        : ""
    }如果你偏好「${gameA.tagsJson.slice(0, 2).join(" / ")}」推荐选《${
      gameA.titleZh
    }》；若更看重「${gameB.tagsJson.slice(0, 2).join(" / ")}」则优先入手《${gameB.titleZh}》。`;
  })();

  const size = 260;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 84;
  const pointFor = (idx: number, value: number) => {
    const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    const r = (Math.max(40, Math.min(100, value)) / 100) * radius;
    return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
  };
  const polyA = RADAR_LABELS_LOC.map((item, i) => pointFor(i, gameA.scoresRadarJson[item.key])).join(" ");
  const polyB = RADAR_LABELS_LOC.map((item, i) => pointFor(i, gameB.scoresRadarJson[item.key])).join(" ");

  const rows: { label: string; valA: string; valB: string; win: "a" | "b" | "tie" }[] = [
    {
      label: isEn ? "Metacritic" : "Metacritic 媒体分",
      valA: `${gameA.metacritic} / 100`,
      valB: `${gameB.metacritic} / 100`,
      win: gameA.metacritic > gameB.metacritic ? "a" : gameB.metacritic > gameA.metacritic ? "b" : "tie",
    },
    {
      label: isEn ? "RAWG Rating" : "RAWG 社区评分",
      valA: `${gameA.rawgRating.toFixed(2)} / 5.0`,
      valB: `${gameB.rawgRating.toFixed(2)} / 5.0`,
      win: gameA.rawgRating > gameB.rawgRating ? "a" : gameB.rawgRating > gameA.rawgRating ? "b" : "tie",
    },
    {
      label: isEn ? "Steam Approval" : "Steam 玩家好评率",
      valA: `${gameA.steamPositivePct}%`,
      valB: `${gameB.steamPositivePct}%`,
      win:
        gameA.steamPositivePct > gameB.steamPositivePct
          ? "a"
          : gameB.steamPositivePct > gameA.steamPositivePct
          ? "b"
          : "tie",
    },
    {
      label: isEn ? "Steam Live CCU" : "当前 Steam 在线",
      valA: formatCcuLoc(gameA.steamCcu, locale),
      valB: formatCcuLoc(gameB.steamCcu, locale),
      win: gameA.steamCcu > gameB.steamCcu ? "a" : gameB.steamCcu > gameA.steamCcu ? "b" : "tie",
    },
    {
      label: isEn ? "30d Velocity" : "近 30 天热度增速",
      valA: formatGrowth(gameA.growthRate30d),
      valB: formatGrowth(gameB.growthRate30d),
      win:
        gameA.growthRate30d > gameB.growthRate30d
          ? "a"
          : gameB.growthRate30d > gameA.growthRate30d
          ? "b"
          : "tie",
    },
    {
      label: isEn ? "Lowest Price" : "当前最低参考价",
      valA:
        priceA !== null
          ? `${formatPriceLoc(priceA, locale)}${
              gameA.bestDeal?.discountPct ? ` (-${gameA.bestDeal.discountPct}%)` : ""
            }`
          : isEn
          ? "TBD"
          : "待定",
      valB:
        priceB !== null
          ? `${formatPriceLoc(priceB, locale)}${
              gameB.bestDeal?.discountPct ? ` (-${gameB.bestDeal.discountPct}%)` : ""
            }`
          : isEn
          ? "TBD"
          : "待定",
      win:
        priceA !== null && priceB !== null
          ? priceA < priceB
            ? "a"
            : priceB < priceA
            ? "b"
            : "tie"
          : "tie",
    },
    {
      label: isEn ? "Est. Playtime" : "参考通关时长",
      valA: isEn ? `~${gameA.playtimeHours}h` : `约 ${gameA.playtimeHours} 小时`,
      valB: isEn ? `~${gameB.playtimeHours}h` : `约 ${gameB.playtimeHours} 小时`,
      win: "tie",
    },
    {
      label: isEn ? "Release Date" : "发售日期",
      valA: gameA.releaseDate,
      valB: gameB.releaseDate,
      win: "tie",
    },
    {
      label: isEn ? "Platforms" : "支持平台",
      valA: gameA.platformsJson.map(getPlatformLabel).join(" / "),
      valB: gameB.platformsJson.map(getPlatformLabel).join(" / "),
      win: "tie",
    },
  ];

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify(isEn ? "Copied comparison link!" : "已复制对比页链接，可直接发给朋友投票");
    } catch {
      notify(isEn ? "Please copy the browser URL" : "请复制浏览器地址栏链接", "info");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500">
          {isEn ? "Popular Matchups:" : "热门对决："}
        </span>
        {HOT_PAIRS.map((p) => (
          <button
            key={p.a + p.b}
            type="button"
            onClick={() => syncPair(p.a, p.b)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              slugA === p.a && slugB === p.b
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
            }`}
          >
            {isEn ? p.labelEn : p.labelZh}
          </button>
        ))}
        <button
          type="button"
          onClick={copyShareUrl}
          className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Copy className="h-3 w-3" />
          {isEn ? "Copy URL" : "复制对比链接"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-11 items-stretch">
        {[
          { side: "A" as const, game: gameA, value: slugA, tone: "border-indigo-300 ring-indigo-100", badge: "bg-indigo-600" },
          { side: "B" as const, game: gameB, value: slugB, tone: "border-emerald-300 ring-emerald-100", badge: "bg-emerald-600" },
        ].map((slot, i) => (
          <React.Fragment key={slot.side}>
            {i === 1 && (
              <div className="flex items-center justify-center md:col-span-1">
                <button
                  type="button"
                  onClick={() => syncPair(slugB, slugA)}
                  title={isEn ? "Swap games" : "互换对比位置"}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs hover:border-indigo-300 hover:text-indigo-600 transition"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className={`md:col-span-5 rounded-2xl border bg-white p-4 shadow-2xs ring-2 ${slot.tone}`}>
              <div className="mb-3 flex items-center gap-2">
                <span className={`rounded px-2 py-0.5 text-[11px] font-extrabold text-white ${slot.badge}`}>
                  {isEn ? `Game ${slot.side}` : `游戏 ${slot.side}`}
                </span>
                <select
                  value={slot.value}
                  onChange={(e) =>
                    slot.side === "A"
                      ? syncPair(e.target.value, slugB)
                      : syncPair(slugA, e.target.value)
                  }
                  aria-label={`Select game ${slot.side}`}
                  className="h-8 flex-1 min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900"
                >
                  {allGames.map((g) => (
                    <option key={g.slug} value={g.slug}>
                      {gameTitleLoc(g, locale)} (MC {g.metacritic})
                    </option>
                  ))}
                </select>
              </div>

              <Link href={`/games/${slot.game.slug}`} className="block aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
                <img
                  src={slot.game.coverImage}
                  alt={gameTitleLoc(slot.game, locale)}
                  className="h-full w-full object-cover hover:scale-105 transition duration-300"
                />
              </Link>

              <div className="mt-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/games/${slot.game.slug}`} className="truncate block text-lg font-extrabold text-slate-900 hover:text-indigo-600">
                    {gameTitleLoc(slot.game, locale)}
                  </Link>
                  <p className="truncate text-xs text-slate-500">
                    {slot.game.developer} · {gameGenresLoc(slot.game, locale).join(" / ")}
                  </p>
                </div>
                <DealCtaButton deal={slot.game.bestDeal} isUpcoming={slot.game.isUpcoming} />
              </div>
              <p className="mt-2 text-xs text-slate-600">{gameVerdictLoc(slot.game, locale)}</p>
            </div>
          </React.Fragment>
        ))}
      </div>

      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:p-5 flex items-start gap-3">
        <Quote className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
        <div className="text-sm leading-6 text-indigo-950">
          <span className="mr-2 rounded bg-indigo-600 px-2 py-0.5 text-[11px] font-bold text-white">
            {isEn ? "Verdict" : "选购结论"}
          </span>
          {verdict}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold">
                <th className="py-3 pl-4 text-left text-slate-500 w-36">
                  {isEn ? "Metric" : "对比维度"}
                </th>
                <th className="px-3 py-3 text-center text-indigo-700 truncate" title={titleA}>{titleA}</th>
                <th className="px-3 py-3 text-center text-emerald-700 truncate" title={titleB}>{titleB}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm tabular-nums">
              {rows.map((r) => (
                <tr key={r.label} className="hover:bg-slate-50/70">
                  <td className="py-3 pl-4 font-medium text-slate-500 text-xs">{r.label}</td>
                  <td className={`px-3 py-3 text-center ${r.win === "a" ? "font-extrabold text-indigo-700 bg-indigo-50/40" : "text-slate-700"}`}>
                    <span className="inline-flex items-center gap-1">
                      {r.valA}
                      {r.win === "a" && <Trophy className="h-3 w-3 text-indigo-600" />}
                    </span>
                  </td>
                  <td className={`px-3 py-3 text-center ${r.win === "b" ? "font-extrabold text-emerald-700 bg-emerald-50/40" : "text-slate-700"}`}>
                    <span className="inline-flex items-center gap-1">
                      {r.valB}
                      {r.win === "b" && <Trophy className="h-3 w-3 text-emerald-600" />}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {isEn ? "6-Axis Editorial Radar" : "编辑六维能力雷达图"}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                {titleA}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                {titleB}
              </span>
            </div>
          </div>

          <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto my-2 h-64 w-64">
            {[60, 80, 100].map((level) => (
              <polygon
                key={level}
                points={RADAR_LABELS_LOC.map((_, i) => pointFor(i, level)).join(" ")}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="1"
              />
            ))}
            {RADAR_LABELS_LOC.map((item, i) => {
              const angle = (Math.PI * 2 * i) / 6 - Math.PI / 2;
              const x2 = cx + Math.cos(angle) * radius;
              const y2 = cy + Math.sin(angle) * radius;
              const lx = cx + Math.cos(angle) * (radius + 26);
              const ly = cy + Math.sin(angle) * (radius + 21);
              return (
                <g key={item.key}>
                  <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#E2E8F0" strokeWidth="1" />
                  <text x={lx} y={ly + 4} textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                    {isEn ? item.en : item.zh}
                  </text>
                </g>
              );
            })}
            <polygon points={polyA} fill="rgba(79,70,229,0.2)" stroke="#4F46E5" strokeWidth="2.2" />
            <polygon points={polyB} fill="rgba(5,150,105,0.2)" stroke="#059669" strokeWidth="2.2" />
          </svg>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-[11px]">
            <div>
              <div className="font-bold text-indigo-700 mb-1 truncate">{titleA}</div>
              <ul className="space-y-1 text-slate-600">
                {gameProsLoc(gameA, locale).slice(0, 2).map((p) => (
                  <li key={p} className="flex items-start gap-1">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 text-indigo-500 shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-bold text-emerald-700 mb-1 truncate">{titleB}</div>
              <ul className="space-y-1 text-slate-600">
                {gameProsLoc(gameB, locale).slice(0, 2).map((p) => (
                  <li key={p} className="flex items-start gap-1">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 text-emerald-500 shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
