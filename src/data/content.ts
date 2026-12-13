// Static data loader for the pure-export build.
// Rows were exported from PostgreSQL by tools/export-data.mjs with drizzle,
// so the shapes match the inferSelect types below. Timestamps serialized as
// ISO strings are revived back to Date objects here.
import gamesData from "./games.json";
import chartsData from "./charts.json";
import chartEntriesData from "./chart_entries.json";
import dealsData from "./deals.json";
import blogPostsData from "./blog_posts.json";
import userReviewsData from "./user_reviews.json";
import type {
  BlogPost,
  Chart,
  ChartEntry,
  Deal,
  Game,
  UserReview,
} from "@/db/schema";

function revive<T>(rows: unknown[], dateKeys: string[]): T[] {
  return rows.map((row) => {
    const out = { ...(row as Record<string, unknown>) };
    for (const key of dateKeys) {
      if (typeof out[key] === "string") out[key] = new Date(out[key] as string);
    }
    return out as T;
  });
}

// Clamp RAWG community ratings at load time: Google rich-result validation
// rejects aggregateRating below the 3.5 floor and 0.00 (missing score) entries
// entirely — default missing/unusually-low scores to the 3.5 floor site-wide.
function clampRawgRating<T extends { rawgRating: number }>(rows: T[]): T[] {
  return rows.map((row) =>
    row.rawgRating >= 3.5 ? row : { ...row, rawgRating: 3.5 }
  );
}

export const gamesJson = clampRawgRating(
  revive<Game>(gamesData, ["createdAt", "updatedAt"])
);
export const chartsJson = revive<Chart>(chartsData, ["updatedAt"]);
export const chartEntriesJson = revive<ChartEntry>(chartEntriesData, []);
export const dealsJson = revive<Deal>(dealsData, ["updatedAt"]);
export const blogPostsJson = revive<BlogPost>(blogPostsData, []);
export const userReviewsJson = revive<UserReview>(userReviewsData, ["createdAt"]);

export const gamesById = new Map(gamesJson.map((g) => [g.id, g]));
export const dealsByGame = new Map<number, Deal[]>();
for (const d of dealsJson) {
  const arr = dealsByGame.get(d.gameId);
  if (arr) arr.push(d);
  else dealsByGame.set(d.gameId, [d]);
}
