"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { useApp } from "./AppProvider";
import { DATA_SNAPSHOT_DATE } from "@/lib/constants";
import { ShieldCheck } from "lucide-react";

export function SiteFooter() {
  const { locale } = useApp();
  const isEn = locale === "en";

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
          <div className="col-span-2">
            <BrandLogo />
            <p className="mt-3 max-w-sm text-xs leading-6 text-slate-600">
              {isEn
                ? "Independent global video game rankings and historical-low price index. Aggregated ratings, live Steam activity, and original editorial curation."
                : "面向全球中文玩家的游戏排行榜与史低价格索引。聚合 RAWG、Metacritic 与 Steam 实时数据，附中文编辑点评与每日多商店史低比价。"}
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600 tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {isEn
                ? `Snapshot: ${DATA_SNAPSHOT_DATE} · Updated Weekly`
                : `数据快照：${DATA_SNAPSHOT_DATE} · 每周更新`}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {isEn ? "Core Charts" : "核心榜单"}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link href="/charts/top-100" className="hover:text-indigo-600">{isEn ? "Global Top 100" : "全球 Top 100"}</Link></li>
              <li><Link href="/charts/new-100" className="hover:text-indigo-600 font-medium text-indigo-700">{isEn ? "New Releases 100" : "新游排行榜 100"}</Link></li>
              <li><Link href="/charts/steam" className="hover:text-indigo-600">{isEn ? "Steam Live CCU" : "Steam 在线人数榜"}</Link></li>
              <li><Link href="/charts/new" className="hover:text-indigo-600">{isEn ? "Latest Releases" : "本周新游速递"}</Link></li>
              <li><Link href="/charts/upcoming" className="hover:text-indigo-600">{isEn ? "Upcoming Games" : "即将发售期待榜"}</Link></li>
              <li><Link href="/charts/2026" className="hover:text-indigo-600">{isEn ? "Best of 2026" : "2026 年度榜"}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {isEn ? "Genres & Deals" : "分类与优惠"}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link href="/charts/genre/rpg" className="hover:text-indigo-600">{isEn ? "Top RPG Games" : "角色扮演 RPG 榜"}</Link></li>
              <li><Link href="/charts/genre/action" className="hover:text-indigo-600">{isEn ? "Top Action Games" : "动作冒险榜"}</Link></li>
              <li><Link href="/charts/genre/indie" className="hover:text-indigo-600">{isEn ? "Top Indie Gems" : "独立精品榜"}</Link></li>
              <li><Link href="/charts/platform/pc" className="hover:text-indigo-600">{isEn ? "Best on PC" : "PC 必玩榜"}</Link></li>
              <li><Link href="/deals/today" className="hover:text-rose-600 font-medium text-rose-600">{isEn ? "Today's All-Time Lows" : "今日史低优惠"}</Link></li>
              <li><Link href="/deals/steam" className="hover:text-indigo-600">{isEn ? "Steam Deals" : "Steam 专区"}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {isEn ? "Tools & About" : "工具与关于"}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li><Link href="/games" className="hover:text-indigo-600">{isEn ? "All Games Library" : "全部游戏库"}</Link></li>
              <li><Link href="/tools/random" className="hover:text-indigo-600">{isEn ? "Random Picker" : "随机游戏推荐"}</Link></li>
              <li><Link href="/tools/compare" className="hover:text-indigo-600">{isEn ? "Compare Games" : "两游戏对比"}</Link></li>
              <li><Link href="/blog" className="hover:text-indigo-600">{isEn ? "Editorial Blog" : "编辑专栏"}</Link></li>
              <li><Link href="/watchlist" className="hover:text-indigo-600">{isEn ? "My Watchlist" : "我的心愿单"}</Link></li>
              <li><Link href="/contact" className="hover:text-indigo-600">{isEn ? "Contact Us" : "联系我们"}</Link></li>
                <li><Link href="/about" className="hover:text-indigo-600">{isEn ? "Methodology & About" : "口径说明与关于"}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 text-[11px] leading-5 text-slate-500">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-slate-700 mb-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              {isEn
                ? "Data Sources & Affiliate Disclosure"
                : "数据来源声明与联盟链接披露（Affiliate Disclosure）"}
            </span>
          </div>
          {isEn ? (
            <>
              <p>
                <strong>Data Attribution:</strong> Base ratings, release dates, and concurrency stats are aggregated from RAWG Video Games Database API, Steam Web API, SteamSpy community estimates, and IsThereAnyDeal price histories. Rankings are strictly independent with zero paid placements.
              </p>
              <p className="mt-1">
                <strong>Affiliate Disclosure:</strong> Outbound purchase links to Steam authorized key stores (Fanatical, CDKeys, Humble Bundle, Green Man Gaming, Epic Games, etc.) may contain affiliate tags. We may earn a small commission at no extra cost to you, supporting ongoing data tracking and editorial reviews.
              </p>
            </>
          ) : (
            <>
              <p>
                <strong>数据来源：</strong>本站基础评分、发售日与热度指标参考自 RAWG Video Games Database API、Steam Web API、SteamSpy 社区采样及 IsThereAnyDeal 跨店价格追踪，实际成交价与锁区政策请以目标商店结算页为准。所有榜单算法保持独立，不接受任何游戏厂商付费买榜。
              </p>
              <p className="mt-1">
                <strong>联盟披露：</strong>部分指向 Steam 授权 Key 商（Fanatical、CDKeys、Humble Bundle、Green Man Gaming、Epic Games 等）的「查看史低 / 前往购买」链接包含联盟追踪参数。你通过这些链接购入游戏不会产生任何额外费用，本站可能获得少量推广佣金以支持服务器运行与每周原创编辑维护。
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-slate-100 pt-6 text-[11px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {isEn
              ? "© 2026 gamecharts.cc · Global Video Game Rankings & Curated Deals"
              : "© 2026 gamecharts.cc · 全球游戏排行榜与史低价格索引"}
          </span>
          <div className="flex items-center gap-4">
            <Link href="/about" className="hover:text-slate-600">{isEn ? "About" : "关于我们"}</Link>
            <Link href="/contact" className="hover:text-slate-600">{isEn ? "Contact" : "联系我们"}</Link>
            <Link href="/about#disclosure" className="hover:text-slate-600">{isEn ? "Disclosure" : "联盟合规"}</Link>
            <a href="/sitemap.xml" className="hover:text-slate-600">sitemap.xml</a>
            <a href="/robots.txt" className="hover:text-slate-600">robots.txt</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
