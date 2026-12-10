"use client";

import React from "react";
import { Heart } from "lucide-react";
import { useApp } from "./AppProvider";

interface WatchlistButtonProps {
  gameId: number;
  titleZh: string;
  titleEn?: string;
  variant?: "icon" | "pill" | "overlay";
  className?: string;
}

export function WatchlistButton({
  gameId,
  titleZh,
  titleEn,
  variant = "icon",
  className = "",
}: WatchlistButtonProps) {
  const { locale, isInWatchlist, toggleWatchlist } = useApp();
  const isEn = locale === "en";
  const displayTitle = isEn && titleEn ? titleEn : titleZh;
  const saved = isInWatchlist(gameId);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWatchlist(gameId, displayTitle);
  };

  const aria = saved
    ? isEn
      ? `Remove ${displayTitle} from watchlist`
      : `将 ${displayTitle} 移出心愿单`
    : isEn
    ? `Add ${displayTitle} to watchlist`
    : `将 ${displayTitle} 加入心愿单`;

  const tip = saved
    ? isEn
      ? "In Watchlist"
      : "已在心愿单"
    : isEn
    ? "Add to Watchlist"
    : "加入心愿单";

  if (variant === "overlay") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={aria}
        title={tip}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full backdrop-blur transition ${
          saved
            ? "bg-rose-600 text-white shadow"
            : "bg-slate-900/55 text-white hover:bg-slate-900/80"
        } ${className}`}
      >
        <Heart className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
      </button>
    );
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
          saved
            ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
        } ${className}`}
      >
        <Heart className={`h-3.5 w-3.5 ${saved ? "fill-rose-600 text-rose-600" : ""}`} />
        <span>
          {saved
            ? isEn
              ? "Saved in Watchlist"
              : "已收藏心愿单"
            : isEn
            ? "Add to Watchlist"
            : "加入心愿单"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={aria}
      title={tip}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
        saved
          ? "border-rose-200 bg-rose-50 text-rose-600"
          : "border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-rose-500"
      } ${className}`}
    >
      <Heart className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
    </button>
  );
}
