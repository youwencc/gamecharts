import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import type { Metadata } from "next";
import Link from "next/link";
import { getAllChartsWithPreview } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";
import { chartHrefFromSlug } from "@/lib/constants";
import { cadenceLoc, chartSubtitleLoc, chartTitleLoc, gameTitleLoc } from "@/lib/i18n";
import { Calendar, Flame, Gamepad2, Globe, Monitor, Trophy } from "lucide-react";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: "All Game Charts",
        description: "Every structured ranking on gamecharts.cc: Global Top 100, New Releases 100, Steam live player charts, yearly lists (2024–2026), genre and platform charts.",
        alternates: {
          canonical: canonicalPath("/charts"),
          languages: languageAlternates("/charts"),
        },
      }
    : {
        title: "全球游戏榜单总览",
        description: "浏览 gamecharts.cc 全部结构化游戏排行榜：全球 Top 100、新游排行榜 100、Steam 在线人数榜、年度榜单（2024–2026）、分类型榜与分平台必玩榜。",
        alternates: {
          canonical: canonicalPath("/charts"),
          languages: languageAlternates("/charts"),
        },
      };
})();

export default async function ChartsIndexPage() {
  const [locale, allCharts] = await Promise.all([
    getServerLocale(),
    getAllChartsWithPreview(),
  ]);
  const isEn = locale === "en";

  const groups = [
    {
      key: "flagship",
      title: isEn ? "Flagship & Live Charts" : "旗舰与实时榜单",
      desc: isEn
        ? "Core weekly recalculated indices and real-time Steam concurrency tables"
        : "每周一自动重算与每日热度校准的核心权威榜单",
      icon: <Trophy className="h-4 w-4 text-amber-600" />,
      items: allCharts.filter((c) => c.category === "flagship"),
    },
    {
      key: "year",
      title: isEn ? "Annual Best-Of Charts" : "年度最佳榜单",
      desc: isEn
        ? "New 100 entries graduate automatically into their release year chart after 90 days"
        : "新游 90 天窗口毕业后自动沉淀入对应年度候选池",
      icon: <Calendar className="h-4 w-4 text-indigo-600" />,
      items: allCharts.filter((c) => c.category === "year"),
    },
    {
      key: "region",
      title: isEn ? "Regional Hot Charts" : "地区热门榜单",
      desc: isEn
        ? "China Hot 100 and Overseas Hot 100 — same rating index, zero overlap between the two"
        : "中国热门 100 与海外热门 100：同一评分口径，两榜互不重叠",
      icon: <Globe className="h-4 w-4 text-sky-600" />,
      items: allCharts.filter((c) => c.category === "region"),
    },
    {
      key: "genre",
      title: isEn ? "Charts by Genre" : "分类型程序化榜单",
      desc: isEn
        ? "10 programmatic genre indices spanning RPG, Action, Indie, Strategy, Roguelike & more"
        : "覆盖 RPG、动作、独立、开放世界、策略、肉鸽等 10 大品类",
      icon: <Gamepad2 className="h-4 w-4 text-emerald-600" />,
      items: allCharts.filter((c) => c.category === "genre"),
    },
    {
      key: "platform",
      title: isEn ? "Charts by Platform" : "分平台必玩榜单",
      desc: isEn
        ? "Curated top picks for PC, PlayStation 5, Xbox Series X|S, and Nintendo Switch 2"
        : "为 PC、PlayStation 5、Xbox Series X|S 与 Switch 2 精准聚合",
      icon: <Monitor className="h-4 w-4 text-slate-700" />,
      items: allCharts.filter((c) => c.category === "platform"),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          {isEn
            ? `${allCharts.length} Structured Charts · Schema.org ItemList Ready`
            : `${allCharts.length} 个结构化榜单 · Schema.org ItemList 就绪`}
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "Global Game Charts Directory" : "全球游戏排行榜中心"}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          {isEn
            ? "Every chart publishes its exact weighting formula, a citable GEO takeaway, editorial commentary, and live lowest-price offers."
            : "每个榜单均公开排序权重口径，附编辑点评、本期重点结论与多渠道实时史低比价。"}
        </p>
      </div>

      <div className="mt-8 space-y-10">
        {groups.map((group) => (
          <section key={group.key}>
            <div className="mb-3.5 flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-200 shadow-2xs">
                {group.icon}
              </span>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">{group.title}</h2>
                <p className="text-xs text-slate-500">{group.desc}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((c) => {
                const isNew100 = c.slug === "new-100";
                return (
                  <Link
                    key={c.slug}
                    href={chartHrefFromSlug(c.slug)}
                    className={`group flex flex-col justify-between rounded-xl border bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md ${
                      isNew100
                        ? "border-indigo-300 ring-1 ring-indigo-100"
                        : "border-slate-200 hover:border-indigo-200"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-bold text-slate-900 group-hover:text-indigo-600">
                          {chartTitleLoc(c, locale)}
                        </h3>
                        {isNew100 ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                            <Flame className="h-2.5 w-2.5" />
                            {isEn ? "TOP PICK" : "主打"}
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 shrink-0">
                            {cadenceLoc(c.updateCadence, locale)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500">
                        {chartSubtitleLoc(c, locale)}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                      <span className="truncate text-slate-600">
                        {c.topGame
                          ? `#1 ${gameTitleLoc(c.topGame, locale)}`
                          : isEn
                          ? "Tracking"
                          : "持续收录"}
                      </span>
                      <span className="ml-2 shrink-0 font-bold text-indigo-600 tabular-nums">
                        {c.entryCount} {isEn ? "games" : "款游戏"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
