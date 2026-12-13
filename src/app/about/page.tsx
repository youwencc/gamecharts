import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import type { Metadata } from "next";
import Link from "next/link";
import { getServerLocale } from "@/lib/i18n-server";
import { DATA_SNAPSHOT_DATE } from "@/lib/constants";
import { Database, Scale, ShieldCheck, Sparkles } from "lucide-react";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: "About & Methodology",
        description: "How gamecharts.cc ranks games: Top 100 formula, New 100 breakout boost, data pipeline (RAWG, Metacritic, Steam) and affiliate link disclosure.",
        alternates: {
          canonical: canonicalPath("/about"),
          languages: languageAlternates("/about"),
        },
      }
    : {
        title: "关于与口径说明",
        description: "gamecharts.cc 榜单排序算法、New 100 黑马公式、多源数据管线及联盟链接披露。",
        alternates: {
          canonical: canonicalPath("/about"),
          languages: languageAlternates("/about"),
        },
      };
})();

export default async function AboutPage() {
  const locale = await getServerLocale();
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-4xl px-4 py-9 sm:px-6 space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          {isEn ? `Snapshot ${DATA_SNAPSHOT_DATE}` : `版本快照 ${DATA_SNAPSHOT_DATE}`}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "About gamecharts.cc" : "关于 gamecharts.cc"}
        </h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          {isEn ? (
            <>
              <strong>gamecharts.cc</strong> is an independent bilingual video game ranking platform and historical-low price index. We pair open player &amp; critic data with original editorial curation so rankings stay transparent, durable, and verifiable.
            </>
          ) : (
            <>
              <strong>gamecharts.cc</strong> 是一个面向全球中文玩家的游戏排行榜与史低价格索引：评分与热度数据聚合自 RAWG、Metacritic、Steam 等公开渠道，每条榜单附中文编辑点评，排序权重与数据口径对外公开。
            </>
          )}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Scale className="h-5 w-5 text-indigo-600" />
          {isEn ? "Ranking Methodology" : "核心榜单排序口径白皮书"}
        </h2>
        <div className="mt-4 space-y-4 text-sm leading-6 text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="font-bold text-slate-900">
              {isEn ? "1. Global Top 100 (Enduring Excellence)" : "1. 全球 Top 100（看存量王者）"}
            </h3>
            <p className="mt-1 text-xs leading-6 text-slate-600">
              {isEn
                ? "Weighted 40% RAWG community rating + 35% Metacritic critic average + 25% long-tail Steam concurrency and positive review ratio. Recalculated every Monday with zero paid placements."
                : "综合加权公式：RAWG 社区均分（40%）+ Metacritic 媒体综合分（35%）+ Steam 长期同时在线与好评率权重（25%）。每周一自动校准，不接受任何付费置顶或商业买榜。"}
            </p>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
            <h3 className="font-bold text-indigo-950">
              {isEn ? "2. New Releases Top 100 (90-Day Movers)" : "2. 新游排行榜 100 / New 100（看增量黑马）"}
            </h3>
            <p className="mt-1 text-xs leading-6 text-indigo-900/90">
              {isEn
                ? "Includes only titles launched within the last 90 days, weighted 60% RAWG rating + 40% first-month velocity. Rebuilt every Monday; after 90 days, entries automatically roll into their annual best-of pool."
                : "仅纳入发售 90 天内的游戏，按「RAWG 评分折算分 × 60% + 首月热度增速 × 40%」每周一自动重建。超过 90 天窗口期后自动流转入对应年度榜候选池。"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="font-bold text-slate-900">
              {isEn ? "3. Steam Live CCU & Today's Lows" : "3. Steam 在线人数榜 & 今日史低榜"}
            </h3>
            <p className="mt-1 text-xs leading-6 text-slate-600">
              {isEn
                ? "Steam Live sorts purely by concurrent users (CCU). The Historical Low badge activates only when the current price matches or beats the 24-month absolute lowest verified price."
                : "Steam 榜按当前同时在线人数（CCU）客观降序排列；今日史低榜仅在现价低于或等于过去 24 个月全网记录最低成交价时点亮「史低」标识，坚决抵制先涨后折。"}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Database className="h-5 w-5 text-emerald-600" />
          {isEn ? "Data Pipeline & Sources" : "数据来源与内容管理"}
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
                <th className="px-4 py-2.5">{isEn ? "Source" : "数据源"}</th>
                <th className="px-4 py-2.5">{isEn ? "Coverage" : "覆盖维度"}</th>
                <th className="px-4 py-2.5">{isEn ? "Cadence" : "同步频率"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">RAWG API</td>
                <td className="px-4 py-2.5">
                  {isEn ? "Catalog metadata, ratings, release dates, genres & platforms" : "游戏档案、社区评分、发售日期与平台/题材标签"}
                </td>
                <td className="px-4 py-2.5">{isEn ? "Weekly / Daily delta" : "每周一全量 / 每日增量"}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">Steam Web API / SteamSpy</td>
                <td className="px-4 py-2.5">
                  {isEn ? "Live CCU, 24h peaks, approval ratio & 30d growth" : "实时在线人数（CCU）、24h 峰值、好评率与 30 天增速"}
                </td>
                <td className="px-4 py-2.5">{isEn ? "Continuous" : "高频实时采样"}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">IsThereAnyDeal</td>
                <td className="px-4 py-2.5">
                  {isEn ? "Cross-store quotes & verified historical lows across 6 stores" : "Steam / Fanatical / CDKeys / Humble / GMG / Epic 跨店史低"}
                </td>
                <td className="px-4 py-2.5">{isEn ? "Daily" : "每日自动刷新"}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-900">
                  {isEn ? "Editorial Desk" : "gamecharts 编辑部"}
                </td>
                <td className="px-4 py-2.5">
                  {isEn ? "Original verdicts, chart commentary & weekly versus features" : "每款游戏 150-300 字中文介绍、榜单点评与周更深度专栏"}
                </td>
                <td className="px-4 py-2.5">{isEn ? "2 articles / week" : "每周 2 篇专栏 + 持续校对"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="disclosure" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <ShieldCheck className="h-5 w-5 text-rose-600" />
          {isEn ? "Affiliate Disclosure" : "联盟链接合规披露（Affiliate Disclosure）"}
        </h2>
        <p className="mt-3 text-xs leading-6 text-slate-600">
          {isEn
            ? "Outbound retailer links are direct affiliate URLs carrying rel=\"sponsored\" and may earn gamecharts.cc a small referral commission at no extra cost to you. Affiliate relationships never influence scores or chart rankings."
            : "本站部分标有「前往购买 / 史低 / 去预购」的外链为直连联盟链接（均标注 rel=\"sponsored\"），可能包含联盟推广参数。你支付的价格与直接访问商店完全一致，不会产生任何额外费用。佣金关系绝不影响任何游戏的评分与榜单排序。"}
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link href="/charts/top-100" className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            {isEn ? "Explore Global Top 100" : "探索全球 Top 100"}
          </Link>
        </div>
      </section>
    </div>
  );
}
