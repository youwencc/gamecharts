"use client";

import React from "react";
import { Copy, ExternalLink, Image as ImageIcon, Link2, X } from "lucide-react";
import { formatPriceLoc, type Locale } from "@/lib/i18n";

export interface ShareCardData {
  slug: string;
  titleZh: string;
  titleEn: string;
  coverImage: string;
  chartTitle: string;
  rank: number;
  rankDelta?: number;
  isNewEntry?: boolean;
  metacritic: number;
  rawgRating: number;
  bestPrice: number | null;
  discountPct: number;
  isHistoricalLow: boolean;
  verdict: string;
}

export function ShareCardModal({
  data,
  locale = "zh",
  onClose,
  onCopied,
}: {
  data: ShareCardData | null;
  locale?: Locale;
  onClose: () => void;
  onCopied: (message: string) => void;
}) {
  if (!data) return null;
  const isEn = locale === "en";
  const primaryTitle = isEn ? data.titleEn : data.titleZh;
  const secondaryTitle = isEn ? data.titleZh : data.titleEn;

  const pageUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/games/${data.slug}`
      : `https://gamecharts.cc/games/${data.slug}`;

  const deltaText = data.isNewEntry
    ? isEn
      ? "NEW ENTRY"
      : "新入榜"
    : data.rankDelta && data.rankDelta > 0
    ? isEn
      ? `↑${data.rankDelta} WoW`
      : `较上周 ↑${data.rankDelta}`
    : data.rankDelta && data.rankDelta < 0
    ? isEn
      ? `↓${Math.abs(data.rankDelta)} WoW`
      : `较上周 ↓${Math.abs(data.rankDelta)}`
    : isEn
    ? "Steady"
    : "排名稳定";

  const citationText = isEn
    ? `[${data.chartTitle} #${data.rank}] ${data.titleEn} (MC ${data.metacritic} / RAWG ${data.rawgRating.toFixed(
        2
      )}, ${deltaText})${
        data.bestPrice !== null
          ? ` | ${data.isHistoricalLow ? "All-Time Low" : "Lowest"} ${formatPriceLoc(
              data.bestPrice,
              "en"
            )}${data.discountPct > 0 ? ` (-${data.discountPct}%)` : ""}`
          : ""
      } — ${data.verdict} ${pageUrl}`
    : `【${data.chartTitle} #${data.rank}】《${data.titleZh}》（MC ${data.metacritic} / RAWG ${data.rawgRating.toFixed(
        2
      )}，${deltaText}）${
        data.bestPrice !== null
          ? `｜当前${data.isHistoricalLow ? "史低" : "最低"} ${formatPriceLoc(
              data.bestPrice,
              "zh"
            )}${data.discountPct > 0 ? ` (-${data.discountPct}%)` : ""}`
          : ""
      } —— ${data.verdict} ${pageUrl}`;

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onCopied(label);
    } catch {
      onCopied(isEn ? "Ready to copy manually" : "已生成文案，请手动复制");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {isEn ? "Shareable Rank Card" : "可分享榜单排位卡片"}
            </h3>
            <p className="text-xs text-slate-500">
              {isEn
                ? "Rank snapshot with a copyable citation snippet"
                : "榜单排位快照与可复制的引用文案"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label={isEn ? "Close" : "关闭"}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-white shadow-lg">
          <div className="relative h-48 w-full">
            <img
              src={data.coverImage}
              alt={primaryTitle}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-slate-950/20" />
            <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
              <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-extrabold tracking-tight shadow tabular-nums">
                #{data.rank}
              </span>
              <span className="rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">
                {data.chartTitle}
              </span>
            </div>
            <div className="absolute right-3.5 top-3.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">
              {deltaText}
            </div>
            <div className="absolute bottom-3.5 left-4 right-4">
              <div className="text-xl font-extrabold leading-tight tracking-tight">
                {primaryTitle}
              </div>
              <div className="mt-0.5 text-xs text-slate-300">{secondaryTitle}</div>
            </div>
          </div>

          <div className="p-4">
            <p className="text-xs leading-5 text-slate-300">“{data.verdict}”</p>
            <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
              <div className="flex items-center gap-3 tabular-nums">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">MC</div>
                  <div className="text-base font-extrabold text-emerald-400">{data.metacritic}</div>
                </div>
                <div className="h-6 w-px bg-white/10" />
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">RAWG</div>
                  <div className="text-base font-extrabold text-white">
                    {data.rawgRating.toFixed(2)}
                  </div>
                </div>
                <div className="h-6 w-px bg-white/10" />
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    {data.isHistoricalLow
                      ? isEn
                        ? "LOW"
                        : "史低价"
                      : isEn
                      ? "PRICE"
                      : "参考价"}
                  </div>
                  <div className="text-base font-extrabold text-rose-400">
                    {formatPriceLoc(data.bestPrice, locale)}
                    {data.discountPct > 0 && (
                      <span className="ml-1 text-[11px]">-{data.discountPct}%</span>
                    )}
                  </div>
                </div>
              </div>
                <span className="text-[11px] font-bold tracking-tight text-indigo-300">
                全球游戏排行榜 gamecharts.cc
                </span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() =>
              copyText(
                citationText,
                isEn ? "Copied citation snippet" : "已复制可引用排行文案"
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
          >
            <Copy className="h-3.5 w-3.5" />
            {isEn ? "Copy Quote" : "复制引用文案"}
          </button>
          <button
            type="button"
            onClick={() =>
              copyText(pageUrl, isEn ? "Copied game link" : "已复制详情页链接")
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Link2 className="h-3.5 w-3.5" />
            {isEn ? "Copy Link" : "复制链接"}
          </button>
          </div>
        </div>
      </div>
  );
}