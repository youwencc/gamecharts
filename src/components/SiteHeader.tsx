"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "./BrandLogo";
import { useApp } from "./AppProvider";
import {
  BookOpen,
  ChevronDown,
  Flame,
  Globe,
  Heart,
  Menu,
  Scale,
  Search,
  Shuffle,
  Trophy,
  X,
} from "lucide-react";
import { getScoreBadgeClasses } from "@/lib/constants";
import { blogTitleLoc, cadenceLoc, chartTitleLoc, formatPriceLoc } from "@/lib/i18n";

interface SearchResponse {
  games: {
    id: number;
    slug: string;
    titleZh: string;
    titleEn: string;
    coverImage: string;
    metacritic: number;
    genresZh: string[];
    isNewRelease: boolean;
    bestPrice: number | null;
    discountPct: number;
    isHistoricalLow: boolean;
  }[];
  charts: {
    slug: string;
    titleZh: string;
    category: string;
    filterValue: string | null;
    updateCadence: string;
    href: string;
  }[];
  posts: {
    slug: string;
    titleZh: string;
    category: string;
    publishedAt: string;
  }[];
}

const NAV_ITEMS = [
  {
    href: "/charts",
    labelZh: "榜单",
    labelEn: "Charts",
    match: (p: string) => p === "/charts" || (p.startsWith("/charts/") && p !== "/charts/new-100"),
  },
  {
    href: "/charts/new-100",
    labelZh: "新游100",
    labelEn: "New 100",
    badgeZh: "周更",
    badgeEn: "NEW",
    match: (p: string) => p === "/charts/new-100",
  },
  {
    href: "/deals/today",
    labelZh: "今日史低",
    labelEn: "Deals",
    match: (p: string) => p.startsWith("/deals"),
  },
  {
    href: "/games",
    labelZh: "游戏库",
    labelEn: "Games",
    match: (p: string) => p.startsWith("/games"),
  },
  {
    href: "/blog",
    labelZh: "专栏",
    labelEn: "Blog",
    match: (p: string) => p.startsWith("/blog"),
  },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, isSwitchingLocale, watchlistIds } = useApp();
  const isEn = locale === "en";

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setToolsOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (toolsRef.current && !toolsRef.current.contains(target)) setToolsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          setResults(await res.json());
        }
      } catch {
        // aborted
      } finally {
        setSearching(false);
      }
    }, 160);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/games?q=${encodeURIComponent(q)}` : "/games");
  };

  const count = watchlistIds.size;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2.5 px-4 sm:px-6">
        <div className="flex items-center gap-4 min-w-0">
          <Link href="/" className="shrink-0 focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5" aria-label={isEn ? "Primary navigation" : "主导航"}>
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const badge = isEn ? item.badgeEn : item.badgeZh;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <span>{isEn ? item.labelEn : item.labelZh}</span>
                  {badge && (
                    <span className="rounded bg-indigo-600 px-1 py-0.5 text-[10px] font-semibold leading-none text-white">
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="relative" ref={toolsRef}>
              <button
                type="button"
                onClick={() => setToolsOpen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  pathname.startsWith("/tools")
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>{isEn ? "Tools" : "工具"}</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>
              {toolsOpen && (
                <div className="absolute left-0 top-full mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  <Link
                    href="/tools/random"
                    onClick={() => setToolsOpen(false)}
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 hover:bg-slate-50"
                  >
                    <Shuffle className="mt-0.5 h-4 w-4 text-indigo-600 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {isEn ? "Random Picker" : "随机游戏推荐"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {isEn ? "Roll a game by budget & platform" : "按预算与平台摇今晚好游"}
                      </div>
                    </div>
                  </Link>
                  <Link
                    href="/tools/compare"
                    onClick={() => setToolsOpen(false)}
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 hover:bg-slate-50"
                  >
                    <Scale className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {isEn ? "Compare Games" : "两游戏对比"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {isEn ? "Scores, radar & lowest prices side-by-side" : "评分 / 雷达 / 史低一站对照"}
                      </div>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Live Search */}
          <div ref={searchRef} className="relative hidden md:block w-48 xl:w-64">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder={isEn ? "Search games, charts..." : "搜游戏、榜单、厂商..."}
                aria-label={isEn ? "Search games or charts" : "全站搜索游戏或榜单"}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={isEn ? "Clear search" : "清除搜索"}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  ⌘K
                </kbd>
              )}
            </form>

            {searchOpen && (
              <div className="absolute right-0 top-full mt-2 w-[380px] max-w-[92vw] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
                <div className="max-h-[420px] overflow-y-auto p-2">
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>
                      {query.trim()
                        ? isEn
                          ? "Matching Games"
                          : "匹配游戏"
                        : isEn
                        ? "Trending Searches"
                        : "热门搜索"}
                    </span>
                    {searching && (
                      <span className="text-indigo-500">{isEn ? "Searching..." : "检索中..."}</span>
                    )}
                  </div>
                  {results && results.games.length > 0 ? (
                    <ul className="space-y-0.5">
                      {results.games.map((g) => (
                        <li key={g.id}>
                          <Link
                            href={`/games/${g.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-slate-50 transition-colors"
                          >
                            <img
                              src={g.coverImage}
                              alt={isEn ? g.titleEn : g.titleZh}
                              className="h-10 w-16 rounded-md object-cover shrink-0 border border-slate-100"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-sm font-semibold text-slate-900">
                                  {isEn ? g.titleEn : g.titleZh}
                                </span>
                                {g.isNewRelease && (
                                  <span className="rounded bg-indigo-50 px-1 py-0.5 text-[10px] font-semibold text-indigo-600 shrink-0">
                                    {isEn ? "NEW" : "新游"}
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-xs text-slate-500">
                                {isEn ? g.titleZh : `${g.titleEn} · ${g.genresZh.slice(0, 2).join("/")}`}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${getScoreBadgeClasses(
                                  g.metacritic
                                )}`}
                              >
                                {g.metacritic}
                              </span>
                              {g.bestPrice !== null && (
                                <span
                                  className={`text-[11px] font-semibold tabular-nums ${
                                    g.isHistoricalLow ? "text-rose-600" : "text-slate-600"
                                  }`}
                                >
                                  {g.isHistoricalLow ? (isEn ? "LOW " : "史低 ") : ""}
                                  {formatPriceLoc(g.bestPrice, locale)}
                                </span>
                              )}
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    !searching && (
                      <p className="px-3 py-4 text-center text-xs text-slate-500">
                        {isEn
                          ? `No games found for "${query}". Try another keyword.`
                          : `未找到「${query}」相关游戏，试试英文原名或开发商关键词。`}
                      </p>
                    )
                  )}

                  {results && results.charts.length > 0 && (
                    <div className="mt-2 border-t border-slate-100 pt-2">
                      <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isEn ? "Charts" : "相关榜单"}
                      </div>
                      {results.charts.map((c) => (
                        <Link
                          key={c.slug}
                          href={c.href}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm hover:bg-slate-50"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-800 truncate">
                            <Trophy className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                            <span className="truncate">{chartTitleLoc(c, locale)}</span>
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                            {cadenceLoc(c.updateCadence, locale)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {results && results.posts.length > 0 && (
                    <div className="mt-2 border-t border-slate-100 pt-2">
                      <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isEn ? "Editorial Articles" : "专栏文章"}
                      </div>
                      {results.posts.map((p) => (
                        <Link
                          key={p.slug}
                          href={`/blog/${p.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{blogTitleLoc(p, locale)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                {query.trim() && (
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="flex w-full items-center justify-center border-t border-slate-100 bg-slate-50 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                  >
                    {isEn
                      ? `View all results for "${query.trim()}" →`
                      : `在游戏库中查看「${query.trim()}」全部结果 →`}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Bilingual Toggle (中 / EN) */}
          <div
            role="group"
            aria-label={isEn ? "Switch language" : "切换界面语言"}
            className={`inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 shrink-0 whitespace-nowrap transition-opacity ${
              isSwitchingLocale ? "opacity-70" : "opacity-100"
            }`}
          >
            <Globe className="ml-1.5 mr-1 hidden sm:block h-3.5 w-3.5 text-slate-400 shrink-0" />
            <button
              type="button"
              onClick={() => setLocale("zh")}
              aria-pressed={locale === "zh"}
              className={`h-7 rounded-md px-2 text-xs font-semibold transition-colors ${
                locale === "zh"
                  ? "bg-white text-indigo-700 shadow-2xs ring-1 ring-slate-200/80"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              中
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={`h-7 rounded-md px-2 text-xs font-semibold transition-colors ${
                locale === "en"
                  ? "bg-white text-indigo-700 shadow-2xs ring-1 ring-slate-200/80"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              EN
            </button>
          </div>

          {/* Watchlist shortcut */}
          <Link
            href="/watchlist"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              pathname === "/watchlist"
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
            aria-label={isEn ? "My Watchlist" : "我的心愿单"}
          >
            <Heart
              className={`h-3.5 w-3.5 ${count > 0 ? "fill-rose-500 text-rose-500" : "text-slate-500"}`}
            />
            <span className="hidden sm:inline">{isEn ? "Watchlist" : "心愿单"}</span>
            {count > 0 && (
              <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                {count}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden shrink-0"
            aria-label={isEn ? "Toggle menu" : "打开菜单"}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isEn ? "Search games or studios..." : "搜游戏名称或开发商..."}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm"
            />
          </form>
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium ${
                  item.match(pathname)
                    ? "bg-indigo-50 text-indigo-700"
                    : "bg-slate-50 text-slate-700"
                }`}
              >
                <span>{isEn ? item.labelEn : item.labelZh}</span>
                {item.badgeZh && <Flame className="h-3.5 w-3.5 text-indigo-600" />}
              </Link>
            ))}
            <Link
              href="/tools/random"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700"
            >
              {isEn ? "Random Picker" : "随机推荐"}
            </Link>
            <Link
              href="/tools/compare"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700"
            >
              {isEn ? "Compare Games" : "两游戏对比"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
