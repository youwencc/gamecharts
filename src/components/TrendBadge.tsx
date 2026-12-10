"use client";

import React from "react";
import { ArrowDown, ArrowUp, Minus, Sparkles } from "lucide-react";
import { useApp } from "./AppProvider";

interface TrendBadgeProps {
  delta: number;
  isNewEntry?: boolean;
  compact?: boolean;
}

export function TrendBadge({ delta, isNewEntry = false, compact = false }: TrendBadgeProps) {
  const { locale } = useApp();
  const isEn = locale === "en";

  if (isNewEntry) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded-full bg-indigo-50 font-bold text-indigo-700 ring-1 ring-inset ring-indigo-200 whitespace-nowrap ${
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
        }`}
      >
        <Sparkles className="h-2.5 w-2.5" />
        {isEn ? "NEW" : "新入榜"}
      </span>
    );
  }

  if (delta > 0) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 font-bold text-emerald-600 tabular-nums whitespace-nowrap ${
          compact ? "text-[11px]" : "rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] ring-1 ring-inset ring-emerald-200/80"
        }`}
        title={isEn ? `Up ${delta} vs last week` : `较上周上升 ${delta} 位`}
      >
        <ArrowUp className="h-3 w-3 stroke-[2.5]" />
        {delta}
      </span>
    );
  }

  if (delta < 0) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 font-bold text-red-600 tabular-nums whitespace-nowrap ${
          compact ? "text-[11px]" : "rounded-full bg-red-50 px-2 py-0.5 text-[11px] ring-1 ring-inset ring-red-200/80"
        }`}
        title={isEn ? `Down ${Math.abs(delta)} vs last week` : `较上周下降 ${Math.abs(delta)} 位`}
      >
        <ArrowDown className="h-3 w-3 stroke-[2.5]" />
        {Math.abs(delta)}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center text-slate-400 tabular-nums ${
        compact ? "text-[11px]" : "px-2 py-0.5 text-[11px]"
      }`}
      title={isEn ? "Unchanged vs last week" : "与上周持平"}
    >
      <Minus className="h-3 w-3" />
    </span>
  );
}
