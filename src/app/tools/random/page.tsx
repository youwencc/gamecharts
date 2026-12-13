import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import type { Metadata } from "next";
import { getAllGamesWithBestDeal } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import { RandomPickerClient } from "@/components/RandomPickerClient";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: "Random Game Picker",
        description: "Pick a random game from 600+ scored titles, scoped by genre, platform and rating floor.",
        alternates: {
          canonical: canonicalPath("/tools/random"),
          languages: languageAlternates("/tools/random"),
        },
      }
    : {
        title: "随机挑游戏",
        description: "从 600+ 款高分游戏里随机挑一款：可按类型、平台与评分门槛圈定范围。",
        alternates: {
          canonical: canonicalPath("/tools/random"),
          languages: languageAlternates("/tools/random"),
        },
      };
})();

export default async function RandomToolPage() {
  const [locale, allRaw] = await Promise.all([
    getServerLocale(),
    getAllGamesWithBestDeal(),
  ]);
  const isEn = locale === "en";
  const all = allRaw.filter((g) => !g.isUpcoming);
  const initialGame =
    all.find((g) => g.slug === "clair-obscur-expedition-33") ?? all[0] ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          {isEn ? "Beat Choice Overload" : "告别电子阳痿 · 社交传播工具"}
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "Random Game Picker" : "随机游戏推荐"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? "Dial in platform, budget, and minimum score, then let gamecharts.cc pick tonight's play."
            : "设好平台、预算和评分底线，把「今晚玩什么」交给 gamecharts.cc 的高分奖池。"}
        </p>
      </div>

      <RandomPickerClient initialGame={initialGame} pool={all} />
    </div>
  );
}
