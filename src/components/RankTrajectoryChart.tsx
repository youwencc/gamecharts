"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { GameChartStanding } from "@/lib/queries";
import { chartHrefFromSlug } from "@/lib/constants";
import { chartTitleLoc } from "@/lib/i18n";
import { useApp } from "./AppProvider";
import { TrendBadge } from "./TrendBadge";
import { ArrowUpRight, Trophy } from "lucide-react";

export function RankTrajectoryChart({ standings }: { standings: GameChartStanding[] }) {
  const { locale } = useApp();
  const isEn = locale === "en";
  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (standings.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
        {isEn
          ? "Not yet tracked in a recurring weekly chart."
          : "该游戏暂未进入周期性榜单追踪，敬请期待下次周一重建。"}
      </div>
    );
  }

  const active = standings[activeIdx] ?? standings[0];
  const points = active.entry.rankHistoryJson ?? [];
  const width = 560;
  const height = 168;
  const padX = 36;
  const padY = 22;

  const ranks = points.map((p) => p.rank);
  const minRank = Math.max(1, Math.min(...ranks, 1));
  const maxRank = Math.max(minRank + 4, Math.max(...ranks) + 2);

  const coords = points.map((pt, i) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (i / (points.length - 1)) * (width - padX * 2);
    const y = padY + ((pt.rank - minRank) / (maxRank - minRank)) * (height - padY * 2);
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`
      : "";

  const bestEver = Math.min(...ranks);
  const focused = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            {isEn ? "Chart Standings & Rank History" : "站内榜单排位与历史走势"}
          </h2>
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          {isEn ? (
            <>
              Ranked on <strong className="text-slate-900 tabular-nums">{standings.length}</strong> charts
            </>
          ) : (
            <>
              已登上 <strong className="text-slate-900 tabular-nums">{standings.length}</strong> 个结构化榜单
            </>
          )}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {standings.slice(0, 8).map((s, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={s.chart.id}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                setHoverIdx(null);
              }}
              className={`flex flex-col rounded-xl border p-3 text-left transition ${
                isActive
                  ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20"
                  : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
              }`}
            >
              <span className="truncate text-[11px] font-medium text-slate-600">
                {chartTitleLoc(s.chart, locale, true)}
              </span>
              <div className="mt-1.5 flex items-baseline justify-between gap-1">
                <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                  #{s.entry.rank}
                </span>
                <TrendBadge delta={s.entry.rankDelta} isNewEntry={s.entry.isNewEntry} compact />
              </div>
            </button>
          );
        })}
      </div>

      {coords.length > 0 && (
        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">
                {chartTitleLoc(active.chart, locale)}
              </span>
              <Link
                href={chartHrefFromSlug(active.chart.slug)}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-indigo-600 hover:underline"
              >
                {isEn ? "Full chart" : "查看完整榜"}
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600 tabular-nums">
              <span>
                {isEn ? "Peak " : "历史最高 "}
                <strong className="text-emerald-700">#{bestEver}</strong>
              </span>
              {focused && (
                <span>
                  {focused.date} {isEn ? "Rank " : "位次 "}
                  <strong className="text-indigo-700">#{focused.rank}</strong>
                </span>
              )}
            </div>
          </div>

          <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full overflow-visible" role="img">
            <defs>
              <linearGradient id="rankAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((t) => {
              const y = padY + t * (height - padY * 2);
              const labelRank = Math.round(minRank + t * (maxRank - minRank));
              return (
                <g key={t}>
                  <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                  <text x={padX - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#94A3B8" fontFamily="monospace">
                    #{labelRank}
                  </text>
                </g>
              );
            })}

            <path d={areaPath} fill="url(#rankAreaGrad)" />
            <path d={linePath} fill="none" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

            {coords.map((c, i) => {
              const isSelected = hoverIdx === i || (hoverIdx === null && i === coords.length - 1);
              return (
                <g key={c.date} onMouseEnter={() => setHoverIdx(i)} className="cursor-pointer">
                  <circle cx={c.x} cy={c.y} r="12" fill="transparent" />
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? "5.5" : "3.5"}
                    fill={isSelected ? "#4F46E5" : "#FFFFFF"}
                    stroke="#4F46E5"
                    strokeWidth="2.2"
                  />
                  {isSelected && (
                    <text x={c.x} y={c.y - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#312E81" fontFamily="monospace">
                      #{c.rank}
                    </text>
                  )}
                  <text x={c.x} y={height - 4} textAnchor="middle" fontSize="10" fill="#64748B" fontFamily="monospace">
                    {c.date}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
