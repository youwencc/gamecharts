"use client";

import React from "react";
import type { Deal } from "@/db/schema";
import { useApp } from "./AppProvider";
import { formatPriceLoc, regionNoteLoc } from "@/lib/i18n";
import { ExternalLink, Tag } from "lucide-react";

interface DealCtaButtonProps {
  deal: Deal | null;
  isUpcoming?: boolean;
  size?: "sm" | "md";
  showStore?: boolean;
  className?: string;
}

export function DealCtaButton({
  deal,
  isUpcoming = false,
  size = "sm",
  showStore = false,
  className = "",
}: DealCtaButtonProps) {
  const { locale } = useApp();
  const isEn = locale === "en";

  if (!deal) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-400 whitespace-nowrap ${
          size === "md" ? "h-9 px-3.5 text-xs" : "h-8 px-2.5 text-xs"
        } ${className}`}
      >
        {isEn ? "Price TBD" : "价格待定"}
      </span>
    );
  }

  const isHot = deal.isHistoricalLow && deal.discountPct > 0;
  const labelPrefix = isUpcoming
    ? deal.discountPct > 0
      ? isEn
        ? "Pre-Order"
        : "预购折"
      : isEn
      ? "Pre-Order"
      : "去预购"
    : isHot
    ? isEn
      ? "Low"
      : "史低"
    : showStore
    ? deal.storeName
    : isEn
    ? "Best"
    : "最低";

  return (
    <a
      href={deal.affiliateUrl || "#"}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      title={
        isEn
          ? `View on ${deal.storeName} (${regionNoteLoc(deal.regionNote, "en")} · affiliate link)`
          : `前往 ${deal.storeName} 查看（${deal.regionNote} · 含联盟链接）`
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold tabular-nums whitespace-nowrap transition active:scale-[0.98] ${
        size === "md" ? "h-9 px-3.5 text-xs" : "h-8 px-2.5 text-xs"
      } ${
        isHot
          ? "bg-rose-600 text-white shadow-xs hover:bg-rose-700"
          : isUpcoming
          ? "bg-indigo-600 text-white hover:bg-indigo-700"
          : deal.discountPct > 0
          ? "bg-slate-900 text-white hover:bg-slate-800"
          : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
      } ${className}`}
    >
      {isHot && <Tag className="h-3 w-3 shrink-0" />}
      <span>
        {labelPrefix} {formatPriceLoc(deal.currentPrice, locale)}
      </span>
      {deal.discountPct > 0 && (
        <span
          className={`rounded px-1 py-0.5 text-[10px] font-bold leading-none ${
            isHot
              ? "bg-white/20 text-white"
              : "bg-emerald-500/20 text-emerald-300"
          }`}
        >
          -{deal.discountPct}%
        </span>
      )}
      {showStore && !isUpcoming && (
        <ExternalLink className="h-3 w-3 opacity-75 shrink-0" />
      )}
    </a>
  );
}
