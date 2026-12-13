// Real Steam review counts per game (positive+negative), source: SteamSpy
// appdetails. Slugs missing here have no Steam channel — callers fall back to
// wishlistCount heuristics (kept for JSON-LD compliance headroom only).
import countsData from "./steam-review-counts.json";
import type { Game } from "@/db/schema";

export interface ReviewCount {
  positive: number;
  negative: number;
  total: number;
  owners?: string;
}

export function getReviewCount(game: Game): ReviewCount | null {
  const c = (countsData as Record<string, ReviewCount>)[game.slug];
  if (!c || !c.total) return null;
  return c;
}

// 5-star UI value derived from rawgRating (1..5). Rounds to nearest 0.5;
// stars only rendered when rawgRating is present and in a sane range.
export function starValue(game: Game): number | null {
  if (!game.rawgRating || game.rawgRating <= 0) return null;
  return Math.round(game.rawgRating * 2) / 2;
}
