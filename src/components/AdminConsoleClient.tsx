"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { PipelineRun } from "@/db/schema";
import type { DealWithGame, GameWithBestDeal } from "@/lib/queries";
import { useApp } from "./AppProvider";
import { formatPriceLoc, gameTitleLoc } from "@/lib/i18n";
import {
  CheckCircle2,
  Database,
  Lock,
  MousePointerClick,
  RefreshCw,
  Save,
} from "lucide-react";

interface AdminConsoleClientProps {
  initialRuns: PipelineRun[];
  topDeals: DealWithGame[];
  allGames: GameWithBestDeal[];
  chartsCount: number;
}

export function AdminConsoleClient({
  initialRuns,
  topDeals: initialTopDeals,
  allGames,
  chartsCount,
}: AdminConsoleClientProps) {
  const { locale, user, openAuthModal, notify } = useApp();
  const isEn = locale === "en";
  const [runs, setRuns] = useState<PipelineRun[]>(initialRuns);
  const [dealsList, setDealsList] = useState<DealWithGame[]>(initialTopDeals);
  const [syncing, setSyncing] = useState(false);

  const [selectedGameId, setSelectedGameId] = useState<number>(allGames[0]?.id ?? 1);
  const selectedGame = allGames.find((g) => g.id === selectedGameId) ?? allGames[0];
  const [verdictDraft, setVerdictDraft] = useState(selectedGame?.editorialVerdict ?? "");
  const [savingVerdict, setSavingVerdict] = useState(false);

  const isEditor = user?.role === "editor";

  const triggerSync = async (source: "RAWG + SteamSpy" | "IsThereAnyDeal" | "Chart Recalc") => {
    setSyncing(true);
    try {
      const res = await fetch("/api/admin/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "recalc_charts", source }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || (isEn ? "Sync failed" : "执行失败"), "info");
        return;
      }
      setRuns((prev) => [data.run, ...prev]);
      notify(isEn ? `Completed sync: ${source}` : `已完成「${source}」数据同步`);
    } finally {
      setSyncing(false);
    }
  };

  const saveVerdict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGame) return;
    setSavingVerdict(true);
    try {
      const res = await fetch("/api/admin/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_game_verdict",
          gameId: selectedGame.id,
          editorialVerdict: verdictDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || (isEn ? "Save failed" : "更新失败"), "info");
        return;
      }
      notify(
        isEn
          ? `Saved editorial verdict for ${selectedGame.titleEn}`
          : `已保存《${selectedGame.titleZh}》最新编辑短评`
      );
    } finally {
      setSavingVerdict(false);
    }
  };

  const adjustDealPrice = async (deal: DealWithGame, delta: number) => {
    const nextPrice = Math.max(9, deal.currentPrice + delta);
    const res = await fetch("/api/admin/pipeline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_deal_price",
        dealId: deal.id,
        currentPrice: nextPrice,
        isHistoricalLow: nextPrice <= deal.historicalLowPrice,
      }),
    });
    const data = await res.json();
    if (res.ok && data.deal) {
      setDealsList((prev) =>
        prev.map((d) => (d.id === deal.id ? { ...d, ...data.deal } : d))
      );
      notify(
        isEn
          ? `Updated ${deal.game.titleEn} (${deal.storeName}) to ¥${nextPrice}`
          : `已将《${deal.game.titleZh}》${deal.storeName} 报价调整为 ¥${nextPrice}`
      );
    } else {
      notify(data.error || (isEn ? "Update failed" : "调整失败"), "info");
    }
  };

  if (!isEditor) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-2xs">
        <Lock className="mx-auto h-10 w-10 text-indigo-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">
          {isEn ? "Editorial Pipeline Console" : "编辑部数据与管线控制台"}
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-6 text-slate-600">
          {isEn
            ? "Sign in with an editor account to trigger RAWG / SteamSpy / IsThereAnyDeal sync jobs, edit verdicts, calibrate store quotes, and review affiliate click telemetry."
            : "此工作台用于执行 RAWG / SteamSpy / IsThereAnyDeal 榜单校准、维护中文编辑一句话点评及查看联盟出站点击转化。请使用编辑部管理员账号登录体验。"}
        </p>
        <div className="mt-4 inline-block rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 font-mono text-xs text-slate-700">
          editor@gamecharts.cc / Editor2026!
        </div>
        <div className="mt-5">
          <button
            type="button"
            onClick={() => openAuthModal("login")}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {isEn ? "Open Sign-In Dialog" : "打开登录窗口（支持一键填充）"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {(
          [
            {
              source: "RAWG + SteamSpy" as const,
              desc: isEn
                ? `Sync ratings, CCU & 30d velocity across ${allGames.length} games`
                : `同步 ${allGames.length} 款游戏评分、CCU 与 30 天增速`,
            },
            {
              source: "IsThereAnyDeal" as const,
              desc: isEn
                ? "Refresh 6-store quotes and verify all-time lows"
                : "刷新 6 大商店跨店报价与史低标记",
            },
            {
              source: "Chart Recalc" as const,
              desc: isEn
                ? `Recalculate all ${chartsCount} structured charts & timestamps`
                : `重算全站 ${chartsCount} 个结构化榜单与权重时间戳`,
            },
          ]
        ).map((item) => (
          <div
            key={item.source}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Database className="h-4 w-4 text-indigo-600" />
                {item.source}
              </div>
              <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
            </div>
            <button
              type="button"
              disabled={syncing}
              onClick={() => triggerSync(item.source)}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-600 transition disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {isEn ? "Run Sync Now" : "立即运行同步"}
            </button>
          </div>
        ))}
      </div>

      <form
        onSubmit={saveVerdict}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3"
      >
        <h2 className="text-sm font-bold text-slate-900">
          {isEn ? "Quick Edit: One-Line Editorial Verdict" : "快捷编辑：游戏一句话短评"}
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <select
            value={selectedGameId}
            onChange={(e) => {
              const id = Number(e.target.value);
              setSelectedGameId(id);
              const g = allGames.find((x) => x.id === id);
              setVerdictDraft(g?.editorialVerdict ?? "");
            }}
            className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 md:col-span-4"
          >
            {allGames.map((g) => (
              <option key={g.id} value={g.id}>
                {gameTitleLoc(g, locale)} ({g.slug})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            minLength={4}
            maxLength={120}
            value={verdictDraft}
            onChange={(e) => setVerdictDraft(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 px-3 text-xs text-slate-800 md:col-span-6 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={savingVerdict}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 md:col-span-2"
          >
            <Save className="h-3.5 w-3.5" />
            {isEn ? "Save" : "保存短评"}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MousePointerClick className="h-4 w-4 text-rose-600" />
              {isEn ? "Affiliate Click Telemetry & Price Calibration" : "联盟链接点击排行与价格微调"}
            </h2>
            <span className="text-[11px] text-slate-500">{isEn ? "Top 10 Offers" : "Top 10 热门报价"}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-slate-500">
                  <th className="py-2.5 pl-5">{isEn ? "Game / Store" : "游戏 / 商店"}</th>
                  <th className="px-3 py-2.5 text-right">{isEn ? "Price" : "现价"}</th>
                  <th className="px-3 py-2.5 text-right">{isEn ? "Clicks" : "点击量"}</th>
                  <th className="py-2.5 pr-5 text-right">{isEn ? "Adjust" : "校准价格"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {dealsList.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pl-5">
                      <Link href={`/games/${d.game.slug}`} className="font-bold text-slate-900 hover:text-indigo-600">
                        {gameTitleLoc(d.game, locale)}
                      </Link>
                      <div className="text-[11px] text-slate-500">{d.storeName}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                      {formatPriceLoc(d.currentPrice, locale)}
                      <span className="ml-1 text-[10px] text-rose-600">-{d.discountPct}%</span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-indigo-700">
                      {d.clickCount.toLocaleString(isEn ? "en-US" : "zh-CN")}
                    </td>
                    <td className="py-2.5 pr-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => adjustDealPrice(d, -10)}
                          className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] hover:bg-rose-50 hover:text-rose-700"
                        >
                          -¥10
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustDealPrice(d, 10)}
                          className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] hover:bg-slate-100"
                        >
                          +¥10
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="text-sm font-bold text-slate-900 mb-3">
            {isEn ? "Pipeline Audit Logs" : "数据管线同步日志"}
          </h2>
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {runs.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {r.source}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {new Date(r.ranAt).toISOString().slice(0, 16).replace("T", " ")}
                  </span>
                </div>
                <p className="mt-1 leading-5 text-slate-600">{r.summaryZh}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
