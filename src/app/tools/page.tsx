import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import type { Metadata } from "next";
import Link from "next/link";
import { getServerLocale } from "@/lib/i18n-server";
import { ArrowRight, Scale, Shuffle } from "lucide-react";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: "Player Tools",
        description: "Random game picker and in-depth two-game comparison.",
        alternates: {
          canonical: canonicalPath("/tools"),
          languages: languageAlternates("/tools"),
        },
      }
    : {
        title: "实用玩家工具",
        description: "随机游戏推荐与两游戏深度对比工具。",
        alternates: {
          canonical: canonicalPath("/tools"),
          languages: languageAlternates("/tools"),
        },
      };
})();

export default async function ToolsIndexPage() {
  const locale = await getServerLocale();
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "gamecharts.cc Decision Tools" : "gamecharts.cc 玩家决策工具"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {isEn
            ? "Pick what to play next in 10 seconds using live ratings and verified lowest prices."
            : "结合多源评分与史低价格库，帮你 10 秒决定下一款值得投入时间的好游戏。"}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <Link
          href="/tools/random"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
        >
          <div>
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Shuffle className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900 group-hover:text-indigo-600">
              {isEn ? "Random Game Picker" : "随机游戏推荐"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {isEn
                ? "Not sure what to play tonight? Filter by platform, genre, max budget, and minimum Metacritic score, then roll from our game pool."
                : "不知道今晚玩什么？自由设定游玩平台、偏好题材、预算上限与最低 Metacritic 分数，一键摇出命运好游并分享抽签文案。"}
            </p>
          </div>
          <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600">
            {isEn ? "Start Rolling" : "开始命运抽签"}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </div>
        </Link>

        <Link
          href="/tools/compare"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
        >
          <div>
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Scale className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900 group-hover:text-emerald-700">
              {isEn ? "Compare Two Games" : "两游戏深度对比"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {isEn
                ? "Torn between two releases? Compare Metacritic & RAWG scores, Steam live players, historical-low pricing, and a 6-axis radar chart side-by-side."
                : "纠结「A vs B 买哪款更值」？同屏对照 Metacritic/RAWG 评分、Steam 在线人数、史低价格、六维雷达图与自动生成的中文选购结论。"}
            </p>
          </div>
          <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
            {isEn ? "Compare Now" : "进入双游对比"}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </div>
        </Link>
      </div>
    </div>
  );
}
