import {
  pgTable,
  serial,
  text,
  integer,
  real,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export interface RankHistoryPoint {
  date: string;
  rank: number;
}

export interface ScoresRadar {
  gameplay: number;
  visuals: number;
  story: number;
  replayability: number;
  audio: number;
  value: number;
}

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"), // 'user' | 'editor'
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const games = pgTable(
  "games",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    titleZh: text("title_zh").notNull(),
    titleEn: text("title_en").notNull(),
    coverImage: text("cover_image").notNull(),
    coverPosition: text("cover_position").notNull().default("center center"),
    releaseDate: text("release_date").notNull(), // YYYY-MM-DD
    releaseYear: integer("release_year").notNull(),
    developer: text("developer").notNull(),
    publisher: text("publisher").notNull(),
    rawgRating: real("rawg_rating").notNull().default(4.2), // 0..5
    metacritic: integer("metacritic").notNull().default(85), // 0..100
    steamPositivePct: integer("steam_positive_pct").notNull().default(88), // 0..100
    steamCcu: integer("steam_ccu").notNull().default(0),
    steamPeak24h: integer("steam_peak_24h").notNull().default(0),
    growthRate30d: real("growth_rate_30d").notNull().default(0), // percentage e.g. 142.5
    isNewRelease: boolean("is_new_release").notNull().default(false), // <= 90 days
    isUpcoming: boolean("is_upcoming").notNull().default(false),
    summaryZh: text("summary_zh").notNull(),
    editorialVerdict: text("editorial_verdict").notNull(),
    prosJson: jsonb("pros_json").$type<string[]>().notNull().default([]),
    consJson: jsonb("cons_json").$type<string[]>().notNull().default([]),
    genresJson: jsonb("genres_json").$type<string[]>().notNull().default([]),
    genresZhJson: jsonb("genres_zh_json").$type<string[]>().notNull().default([]),
    platformsJson: jsonb("platforms_json").$type<string[]>().notNull().default([]),
    tagsJson: jsonb("tags_json").$type<string[]>().notNull().default([]),
    // Gameplay screenshots (local files under /images/screenshots/, RAWG-sourced).
    screenshotsJson: jsonb("screenshots_json").$type<string[]>().notNull().default([]),
    playtimeHours: integer("playtime_hours").notNull().default(30),
    scoresRadarJson: jsonb("scores_radar_json")
      .$type<ScoresRadar>()
      .notNull()
      .default({
        gameplay: 88,
        visuals: 88,
        story: 84,
        replayability: 85,
        audio: 87,
        value: 89,
      }),
    wishlistCount: integer("wishlist_count").notNull().default(1200),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("games_release_year_idx").on(table.releaseYear),
    index("games_is_new_idx").on(table.isNewRelease),
    index("games_is_upcoming_idx").on(table.isUpcoming),
    index("games_metacritic_idx").on(table.metacritic),
  ]
);

export const charts = pgTable(
  "charts",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    titleZh: text("title_zh").notNull(),
    subtitleZh: text("subtitle_zh").notNull(),
    category: text("category").notNull(), // 'flagship' | 'year' | 'genre' | 'platform'
    filterValue: text("filter_value"),
    methodologyZh: text("methodology_zh").notNull(),
    geoQuoteZh: text("geo_quote_zh").notNull(),
    editorialNoteZh: text("editorial_note_zh").notNull(),
    updateCadence: text("update_cadence").notNull().default("每周一更新"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("charts_category_idx").on(table.category)]
);

export const chartEntries = pgTable(
  "chart_entries",
  {
    id: serial("id").primaryKey(),
    chartId: integer("chart_id")
      .notNull()
      .references(() => charts.id, { onDelete: "cascade" }),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    rank: integer("rank").notNull(),
    previousRank: integer("previous_rank"),
    rankDelta: integer("rank_delta").notNull().default(0), // positive = moved up
    isNewEntry: boolean("is_new_entry").notNull().default(false),
    compositeScore: real("composite_score").notNull().default(90),
    rankNoteZh: text("rank_note_zh"),
    rankHistoryJson: jsonb("rank_history_json")
      .$type<RankHistoryPoint[]>()
      .notNull()
      .default([]),
  },
  (table) => [
    uniqueIndex("chart_entries_chart_game_uidx").on(table.chartId, table.gameId),
    index("chart_entries_chart_rank_idx").on(table.chartId, table.rank),
    index("chart_entries_game_idx").on(table.gameId),
  ]
);

export const deals = pgTable(
  "deals",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    storeSlug: text("store_slug").notNull(), // steam | fanatical | cdkeys | humble | epic | gmg
    storeName: text("store_name").notNull(),
    currency: text("currency").notNull().default("CNY"),
    originalPrice: integer("original_price").notNull(),
    currentPrice: integer("current_price").notNull(),
    discountPct: integer("discount_pct").notNull().default(0),
    isHistoricalLow: boolean("is_historical_low").notNull().default(false),
    historicalLowPrice: integer("historical_low_price").notNull(),
    regionNote: text("region_note").notNull().default("国区可用"),
    drm: text("drm").notNull().default("Steam"),
    affiliateUrl: text("affiliate_url").notNull(),
    clickCount: integer("click_count").notNull().default(0),
    expiresAt: text("expires_at"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("deals_game_idx").on(table.gameId),
    index("deals_store_idx").on(table.storeSlug),
    index("deals_atl_idx").on(table.isHistoricalLow),
  ]
);

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    titleZh: text("title_zh").notNull(),
    excerptZh: text("excerpt_zh").notNull(),
    category: text("category").notNull(), // '年度盘点' | '榜单解读' | '对比评测'
    coverImage: text("cover_image").notNull(),
    authorName: text("author_name").notNull(),
    authorRole: text("author_role").notNull(),
    readMinutes: integer("read_minutes").notNull().default(6),
    contentMarkdown: text("content_markdown").notNull(),
    relatedGameSlugsJson: jsonb("related_game_slugs_json")
      .$type<string[]>()
      .notNull()
      .default([]),
    geoSummaryZh: text("geo_summary_zh").notNull(),
    viewsCount: integer("views_count").notNull().default(1800),
    publishedAt: text("published_at").notNull(), // YYYY-MM-DD
  },
  (table) => [index("blog_posts_category_idx").on(table.category)]
);

export const watchlistItems = pgTable(
  "watchlist_items",
  {
    id: serial("id").primaryKey(),
    ownerKey: text("owner_key").notNull(), // user:<id> or guest:<uuid>
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    targetPrice: integer("target_price"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("watchlist_owner_game_uidx").on(table.ownerKey, table.gameId),
    index("watchlist_owner_idx").on(table.ownerKey),
  ]
);

export const userReviews = pgTable(
  "user_reviews",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull(), // 1..10
    platform: text("platform").notNull().default("PC"),
    playtimeHours: integer("playtime_hours").notNull().default(20),
    commentZh: text("comment_zh").notNull(),
    helpfulCount: integer("helpful_count").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("user_reviews_game_idx").on(table.gameId)]
);

export const pipelineRuns = pgTable("pipeline_runs", {
  id: serial("id").primaryKey(),
  source: text("source").notNull(),
  status: text("status").notNull().default("success"),
  recordsUpdated: integer("records_updated").notNull().default(0),
  summaryZh: text("summary_zh").notNull(),
  ranAt: timestamp("ran_at").notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Game = typeof games.$inferSelect;
export type Chart = typeof charts.$inferSelect;
export type ChartEntry = typeof chartEntries.$inferSelect;
export type Deal = typeof deals.$inferSelect;
export type BlogPost = typeof blogPosts.$inferSelect;
export type WatchlistItem = typeof watchlistItems.$inferSelect;
export type UserReview = typeof userReviews.$inferSelect;
export type PipelineRun = typeof pipelineRuns.$inferSelect;
