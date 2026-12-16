// Static-export data layer (replaces the former PostgreSQL queries).
// Same exported function names and return shapes as the previous version so
// every page keeps working; the source is src/data/*.json instead of the DB.
import type {
  BlogPost,
  Chart,
  ChartEntry,
  Deal,
  Game,
  UserReview,
} from "@/db/schema";
import {
  blogPostsJson,
  chartEntriesJson,
  chartsJson,
  dealsByGame,
  dealsJson,
  gamesById,
  gamesJson,
  gameIntrosBySlug,
  jpgCover,
  userReviewsJson,
} from "@/data/content";
import { getGameSpecsBySlug } from "@/data/game-specs";

export type GameWithBestDeal = Game & { bestDeal: Deal | null };
export type ChartEntryWithGame = ChartEntry & {
  game: Game;
  bestDeal: Deal | null;
};
export type ChartWithPreview = Chart & {
  preview: ChartEntryWithGame[];
  topGame: Game | null;
  entryCount: number;
};
export type GameChartStanding = { chart: Chart; entry: ChartEntry };
export type DealWithGame = Deal & { game: Game };
export type { BlogPost };

function pickBestDeal(gameDeals: Deal[]): Deal | null {
  if (gameDeals.length === 0) return null;
  return [...gameDeals].sort((a, b) => {
    const ra = a.currentPrice / Math.max(a.originalPrice, 1);
    const rb = b.currentPrice / Math.max(b.originalPrice, 1);
    if (ra !== rb) return ra - rb; // 折扣力度更大（现价/原价更低）优先
    return a.currentPrice - b.currentPrice;
  })[0];
}

function getBestDealsMap(gameIds: number[]): Map<number, Deal> {
  const map = new Map<number, Deal>();
  for (const id of gameIds) {
    const rows = dealsByGame.get(id) ?? [];
    const best = pickBestDeal(rows);
    if (best) map.set(id, best);
  }
  return map;
}

function getChartBySlug(slug: string) {
  const chart = chartsJson.find((c) => c.slug === slug);
  if (!chart) return null;
  const bestMap = getBestDealsMap(
    chartEntriesJson.filter((e) => e.chartId === chart.id).map((e) => e.gameId)
  );
  const entries: ChartEntryWithGame[] = chartEntriesJson
    .filter((e) => e.chartId === chart.id)
    .sort((a, b) => a.rank - b.rank)
    .map((e) => ({
      ...e,
      game: gamesById.get(e.gameId)!,
      bestDeal: bestMap.get(e.gameId) ?? null,
    }));
  return { chart, entries };
}

function getAllChartsWithPreview(): ChartWithPreview[] {
  const bestMap = getBestDealsMap([...gamesById.keys()]);
  const withEntries = chartsJson.map((chart) => {
    const entries: ChartEntryWithGame[] = chartEntriesJson
      .filter((e) => e.chartId === chart.id)
      .sort((a, b) => a.rank - b.rank)
      .map((e) => ({
        ...e,
        game: gamesById.get(e.gameId)!,
        bestDeal: bestMap.get(e.gameId) ?? null,
      }));
    return {
      ...chart,
      preview: entries.slice(0, 5),
      topGame: entries[0]?.game ?? null,
      entryCount: entries.length,
    };
  });
  return withEntries.sort((a, b) => a.id - b.id);
}

function getDealsWithGames(options?: {
  atlOnly?: boolean;
  store?: string;
  dedupeByGame?: boolean;
  sort?: "discount" | "popular" | "price";
  limit?: number;
}): DealWithGame[] {
  const atlOnly = options?.atlOnly ?? false;
  const store = options?.store;
  const dedupeByGame = options?.dedupeByGame ?? true;
  const sort = options?.sort ?? "popular";

  let rows: DealWithGame[] = dealsJson
    // Orphan deals whose game vanished from games.json (CI refresh may drop
    // entries) would crash every deals page — drop them at the data layer.
    .filter((d) => gamesById.has(d.gameId))
    .filter((d) => (atlOnly ? d.isHistoricalLow : true))
    .filter((d) => (store ? d.storeSlug === store : true))
    .map((d) => {
      const g = gamesById.get(d.gameId)!;
      return {
        ...d,
        game: g,
      };
    });

  if (dedupeByGame) {
    const seen = new Set<number>();
    rows = rows.filter((r) => {
      if (seen.has(r.gameId)) return false;
      seen.add(r.gameId);
      return true;
    });
  }

  const sorters: Record<string, (a: DealWithGame, b: DealWithGame) => number> = {
    discount: (a, b) => b.discountPct - a.discountPct,
    popular: (a, b) => b.clickCount - a.clickCount,
    price: (a, b) => a.currentPrice - b.currentPrice,
  };
  rows.sort(sorters[sort] ?? sorters.popular);

  return options?.limit ? rows.slice(0, options.limit) : rows;
}

function getAllGamesWithBestDeal(): GameWithBestDeal[] {
  const sorted = [...gamesJson].sort(
    (a, b) => b.metacritic - a.metacritic || b.steamCcu - a.steamCcu
  );
  const bestMap = getBestDealsMap(sorted.map((g) => g.id));
  return sorted.map((g) => ({ ...g, bestDeal: bestMap.get(g.id) ?? null }));
}

function getGameDetailBySlug(slug: string) {
  const game = gamesJson.find((g) => g.slug === slug);
  if (!game) return null;

  const gameDeals = (dealsByGame.get(game.id) ?? []).sort(
    (a, b) => a.currentPrice - b.currentPrice
  );

  const priorityOrder: Record<string, number> = {
    flagship: 0,
    year: 1,
    genre: 2,
    platform: 3,
  };
  const standings: GameChartStanding[] = chartEntriesJson
    .filter((e) => e.gameId === game.id)
    .sort((a, b) => a.rank - b.rank)
    .map((e) => ({ chart: chartsJson.find((c) => c.id === e.chartId)!, entry: e }))
    .sort(
      (a, b) =>
        (priorityOrder[a.chart.category] ?? 9) - (priorityOrder[b.chart.category] ?? 9) ||
        a.entry.rank - b.entry.rank
    );

  const reviews = userReviewsJson
    .filter((r) => r.gameId === game.id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const scoredSimilar = gamesJson
    .filter((o) => o.id !== game.id)
    .map((o) => {
      const sharedGenres = o.genresJson.filter((g) => game.genresJson.includes(g)).length;
      const sharedTags = o.tagsJson.filter((t) => game.tagsJson.includes(t)).length;
      return { game: o, score: sharedGenres * 10 + sharedTags * 4 + o.metacritic * 0.1 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const bestMap = getBestDealsMap(scoredSimilar.map((s) => s.game.id));
  const similarGames: GameWithBestDeal[] = scoredSimilar.map((s) => ({
    ...s.game,
    bestDeal: bestMap.get(s.game.id) ?? null,
  }));

  return {
    game,
    deals: gameDeals,
    bestDeal: pickBestDeal(gameDeals),
    standings,
    reviews,
    similarGames,
    intro: gameIntrosBySlug[slug] ?? null,
    specs: getGameSpecsBySlug(slug),
  };
}

function getHomePageData() {
  const top100 = getChartBySlug("top-100");
  const new100 = getChartBySlug("new-100");
  const allCharts = getAllChartsWithPreview();
  const atlDeals = getDealsWithGames({ atlOnly: true, dedupeByGame: true, sort: "discount", limit: 6 });
  const allGames = getAllGamesWithBestDeal();
  const posts = [...blogPostsJson]
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
    .slice(0, 3);

  const stats = {
    gamesCount: gamesJson.length,
    chartsCount: chartsJson.length,
    dealsCount: dealsJson.length,
    atlCount: dealsJson.filter((d) => d.isHistoricalLow).length,
  };

  const featuredSlugs = [
    "top-100",
    "new-100",
    "steam",
    "upcoming",
    "2026",
    "genre-rpg",
    "genre-indie",
    "platform-pc",
  ];
  const chartMatrix = featuredSlugs
    .map((s) => allCharts.find((c) => c.slug === s))
    .filter((c): c is ChartWithPreview => Boolean(c));

  const releaseFeed = [
    ...allGames
      .filter((g) => g.isUpcoming)
      .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
      .slice(0, 3),
    ...allGames
      .filter((g) => g.isNewRelease && !g.isUpcoming)
      .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
      .slice(0, 3),
  ];

  return {
    heroTop10: (top100?.entries ?? []).slice(0, 10),
    new100Highlight: new100?.chart ?? null,
    chartMatrix,
    atlDeals,
    releaseFeed,
    latestPosts: posts,
    stats,
  };
}

function getBlogPosts(category?: string): BlogPost[] {
  const sorted = [...blogPostsJson].sort((a, b) =>
    a.publishedAt < b.publishedAt ? 1 : -1
  );
  if (category && category !== "全部") {
    return sorted.filter((p) => p.category === category);
  }
  return sorted;
}

function getBlogPostBySlug(slug: string) {
  const post = blogPostsJson.find((p) => p.slug === slug);
  if (!post) return null;

  const relatedSlugs = post.relatedGameSlugsJson ?? [];
  let relatedGames: GameWithBestDeal[] = [];
  if (relatedSlugs.length > 0) {
    const bestMap = getBestDealsMap(
      relatedSlugs.map((s) => gamesJson.find((g) => g.slug === s)?.id ?? -1)
    );
    relatedGames = relatedSlugs
      .map((s) => gamesJson.find((g) => g.slug === s))
      .filter((g): g is Game => Boolean(g))
      .map((g) => ({ ...g, bestDeal: bestMap.get(g.id) ?? null }));
  }

  const otherPosts = [...blogPostsJson]
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
    .filter((p) => p.slug !== slug)
    .slice(0, 3);

  return { post, relatedGames, otherPosts };
}

export {
  pickBestDeal,
  getBestDealsMap,
  getChartBySlug,
  getAllChartsWithPreview,
  getDealsWithGames,
  getAllGamesWithBestDeal,
  getGameDetailBySlug,
  getHomePageData,
  getBlogPosts,
  getBlogPostBySlug,
  jpgCover,
};
