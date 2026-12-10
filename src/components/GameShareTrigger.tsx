"use client";

import React from "react";
import { Share2 } from "lucide-react";
import { useApp } from "./AppProvider";
import type { ShareCardData } from "./ShareCardModal";

export function GameShareTrigger({ data }: { data: ShareCardData }) {
  const { locale, openShareCard } = useApp();
  return (
    <button
      type="button"
      onClick={() => openShareCard(data)}
      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
    >
      <Share2 className="h-3.5 w-3.5" />
      {locale === "en" ? "Share Rank Card" : "分享排位卡"}
    </button>
  );
}
