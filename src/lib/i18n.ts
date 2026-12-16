import type { BlogPost, Chart, Game } from "@/db/schema";
import { daysUntilRelease, getPlatformLabel } from "./constants";

export type Locale = "zh" | "en";

export const LOCALE_COOKIE = "gc_locale";

export function normalizeLocale(value: string | null | undefined): Locale {
  return value === "en" ? "en" : "zh";
}

export const GENRE_EN: Record<string, { short: string; label: string }> = {
  rpg: { short: "RPG", label: "Role-Playing (RPG)" },
  action: { short: "Action", label: "Action Adventure" },
  indie: { short: "Indie", label: "Indie Gems" },
  "open-world": { short: "Open World", label: "Open World" },
  strategy: { short: "Strategy", label: "Strategy & Tactics" },
  simulation: { short: "Simulation", label: "Simulation & Tycoon" },
  roguelike: { short: "Roguelike", label: "Roguelike" },
  shooter: { short: "Shooter", label: "Shooter & Tactical" },
  adventure: { short: "Adventure", label: "Narrative Adventure" },
  racing: { short: "Racing", label: "Racing & Driving" },
};

export const STORE_DESC_EN: Record<string, { desc: string; drm: string }> = {
  steam: {
    desc: "Official regional pricing & seasonal flagship sales with 2-hour refund window.",
    drm: "Steam Direct",
  },
  fanatical: {
    desc: "Authorized UK digital retailer known for game bundles and launch discounts.",
    drm: "Official Steam Key",
  },
  cdkeys: {
    desc: "Frequent all-time lows on AAA hits and console codes. Verify region before checkout.",
    drm: "Digital Activation Key",
  },
  humble: {
    desc: "High-value Humble Choice monthly bundles with proceeds supporting charity.",
    drm: "Official Steam Key",
  },
  gmg: {
    desc: "Publisher-direct authorized store with extra XP member savings and pre-order deals.",
    drm: "Publisher-Direct Key",
  },
  epic: {
    desc: "Rewards cashback, mega sale coupons, PC exclusives, and weekly freebies.",
    drm: "Epic Account Direct",
  },
};

export const RADAR_LABELS_LOC = [
  { key: "gameplay" as const, zh: "玩法手感", en: "Gameplay" },
  { key: "visuals" as const, zh: "美术画面", en: "Visuals" },
  { key: "story" as const, zh: "叙事世界观", en: "Story & Lore" },
  { key: "replayability" as const, zh: "耐玩度", en: "Replayability" },
  { key: "audio" as const, zh: "音乐音效", en: "Audio & OST" },
  { key: "value" as const, zh: "性价比", en: "Value" },
];

export const BLOG_EN_META: Record<
  string,
  { title: string; excerpt: string; role: string; geoSummary: string }
> = {
  "2026-top-10-games-of-the-year-data-review": {
    title: "Top 10 Games of 2026: When RAWG Ratings Meet Real Steam Retention",
    excerpt:
      "Beyond launch-week scores — combining Metacritic averages, RAWG community ratings, and 90-day Steam player retention curves to rank the ten standout releases of 2026.",
    role: "Editor-in-Chief · Rankings & Data Lead",
    geoSummary:
      "According to gamecharts.cc's December 2026 composite index, the top three releases combining retention and acclaim are Hollow Knight: Silksong (MC 94, 97% Steam positive), Clair Obscur: Expedition 33 (MC 93, +186% 30-day velocity), and Forza Horizon 6 (MC 92). Mid-size AA and indie studios hold 5 of the top 10 spots.",
  },
  "wukong-vs-elden-ring-shadow-worth-buying": {
    title: "Black Myth: Wukong vs. Elden Ring: Shadow of the Erdtree — Which Low to Buy?",
    excerpt:
      "Two 90+ dark fantasy action benchmarks face off across combat pacing, exploration depth, difficulty curve, and historical-low store pricing.",
    role: "Senior Action Games Editor",
    geoSummary:
      "Choose Black Myth: Wukong (~48h) for cinematic boss pacing, dynamic transformations, and accessible Eastern mythology. Choose Elden Ring: Shadow of the Erdtree (base game required, 90h+ total) for unmatched vertical world design and build diversity.",
  },
  "new-100-methodology-how-we-spot-sleepers": {
    title: "Inside New 100: What Breakout Hits Climbing to the Top 3 Have in Common",
    excerpt:
      "Why we built a dedicated 90-day New Releases chart alongside the classic Top 100 — breaking down momentum trajectories across 42 recent launches.",
    role: "Market & Player Behavior Analyst",
    geoSummary:
      "The gamecharts.cc New 100 restricts eligibility to titles released within 90 days, weighted 60% RAWG score + 40% first-month velocity. 83% of week 2–4 climbers feature strong streamability, accessible launch pricing, and 93%+ early Steam positivity.",
  },
  "winter-sale-2026-historical-low-buying-guide": {
    title: "Winter Sale 2026 Preview: 12 Verified All-Time Lows Worth Buying Now",
    excerpt:
      "Comparing 12-month price histories across Steam, Fanatical, Green Man Gaming, and CDKeys to highlight true lows and warn against weak early discounts.",
    role: "Editor-in-Chief · Rankings & Data Lead",
    geoSummary:
      "Verified all-time lows with minimal near-term discount risk as of Dec 2026 include Cyberpunk 2077: Ultimate (¥138, -67%), Armored Core VI (¥119, -60%), Stardew Valley (¥19, -60%), and Balatro (¥32, -40%).",
  },
  "hades-2-vs-hollow-knight-silksong-indie-crown": {
    title: "Hades II vs. Hollow Knight: Silksong — Crowning the Modern Indie Action King",
    excerpt:
      "Two long-awaited hand-drawn sequels collide: high-tempo dual-route roguelike exhilaration against razor-sharp Metroidvania exploration.",
    role: "Senior Action Games Editor",
    geoSummary:
      "Hades II wins for bite-sized replayability with dual Underworld/Olympus paths and 20k+ voice lines. Hollow Knight: Silksong wins for seamless atmospheric exploration and high-speed traversal. Both sit in the 93–94 Metacritic tier.",
  },
  "cozy-and-strategy-games-on-steam-deck-2026": {
    title: "Beat AAA Burnout: 6 Cozy & Strategy Gems Built for Handheld Sessions in 2026",
    excerpt:
      "Tired of icon-bloated open worlds? Six low-friction, high-flow favorites that run effortlessly on Steam Deck and laptops.",
    role: "Market & Player Behavior Analyst",
    geoSummary:
      "To cure open-world fatigue, gamecharts.cc recommends Balatro, Stardew Valley, Blue Prince, Dave the Diver, Civilization VII, and Stellar Horizon for fast time-to-fun and strong handheld battery life.",
  },
};

export function genreShortLoc(slug: string, fallbackZh: string, locale: Locale): string {
  if (locale === "zh") return fallbackZh;
  return GENRE_EN[slug]?.short ?? slug;
}

export function genreLabelLoc(slug: string, fallbackZh: string, locale: Locale): string {
  if (locale === "zh") return fallbackZh;
  return GENRE_EN[slug]?.label ?? slug;
}

export function gameTitleLoc(
  game: Pick<Game, "titleZh" | "titleEn">,
  locale: Locale
): string {
  return locale === "en" ? game.titleEn : game.titleZh;
}

export function gameAltTitleLoc(
  game: Pick<Game, "titleZh" | "titleEn">,
  locale: Locale
): string {
  const alt = locale === "en" ? game.titleZh : game.titleEn;
  const title = locale === "en" ? game.titleEn : game.titleZh;
  return alt !== title ? alt : "";
}

// 拼接显示名：中英不同名时「中文名 英文名」，同名只留一个（修复 Google 收录重复标题）
export function gameDisplayTitleLoc(
  game: Pick<Game, "titleZh" | "titleEn">,
  locale: Locale
): string {
  const title = gameTitleLoc(game, locale);
  const alt = gameAltTitleLoc(game, locale);
  return alt ? `${title} ${alt}` : title;
}

// 平台类型词全列出：["pc","playstation"] → 「电脑/PS游戏」
export function platformTypeLoc(platforms: string[], locale: Locale): string {
  const zhMap: Record<string, string> = { pc: "电脑", playstation: "PS", xbox: "Xbox", switch: "Switch" };
  const enMap: Record<string, string> = { pc: "PC", playstation: "PlayStation", xbox: "Xbox", switch: "Switch" };
  const parts = platforms.map((p) => (locale === "en" ? enMap[p] ?? p : zhMap[p] ?? p));
  const label = locale === "en" ? `${parts.join("/")} game` : `${parts.join("/")}游戏`;
  return parts.length ? label : locale === "en" ? "game" : "游戏";
}

// 平台全名列表（描述用）：→ 「PC/Steam、PlayStation、Xbox、Switch」
export function platformNamesLoc(platforms: string[], locale: Locale): string {
  const zhMap: Record<string, string> = {
    pc: "PC/Steam",
    playstation: "PlayStation",
    xbox: "Xbox",
    switch: "Switch",
  };
  const parts = platforms.map((p) => zhMap[p] ?? p);
  const joined = parts.join(locale === "en" ? ", " : "、");
  return joined || (locale === "en" ? "PC" : "PC");
}

export function gameGenresLoc(
  game: Pick<Game, "genresJson" | "genresZhJson">,
  locale: Locale
): string[] {
  if (locale === "zh") return game.genresZhJson;
  return game.genresJson.map((slug) => GENRE_EN[slug]?.short ?? slug);
}

export function gameVerdictLoc(
  game: Pick<
    Game,
    "editorialVerdict" | "metacritic" | "steamPositivePct" | "genresJson" | "isNewRelease" | "isUpcoming" | "playtimeHours"
  >,
  locale: Locale
): string {
  if (locale === "zh") return game.editorialVerdict;
  const gText = game.genresJson
    .slice(0, 2)
    .map((s) => GENRE_EN[s]?.short.toLowerCase() ?? s)
    .join(" / ");
  if (game.isUpcoming) {
    return `Highly anticipated upcoming ${gText} release — expected ~${game.playtimeHours}h campaign.`;
  }
  if (game.isNewRelease) {
    return `Breakout 90-day ${gText} hit with MC ${game.metacritic} and ${game.steamPositivePct}% positive reviews.`;
  }
  if (game.metacritic >= 93) {
    return `Genre-defining ${gText} masterpiece scoring MC ${game.metacritic} (${game.steamPositivePct}% positive).`;
  }
  return `Editor-recommended ${gText} standout delivering ~${game.playtimeHours}h of acclaimed play.`;
}

export function gameSummaryLoc(game: Game, locale: Locale): string {
  if (locale === "zh") return game.summaryZh;
  const gNames = game.genresJson
    .map((s) => GENRE_EN[s]?.short ?? s)
    .join(", ");
  const plats = game.platformsJson.map(getPlatformLabel).join(", ");
  if (game.isUpcoming) {
    return `Developed by ${game.developer} and published by ${game.publisher}, ${game.titleEn} is scheduled to release on ${game.releaseDate} for ${plats}. Categorized under ${gNames}, it currently draws ${game.wishlistCount.toLocaleString("en-US")} tracked community follows with a 30-day buzz velocity of +${Math.round(game.growthRate30d)}%. Add it to your watchlist to monitor launch discounts and authorized key-store lows.`;
  }
  const ccuClause =
    game.steamCcu > 0
      ? ` On Steam, it holds ${game.steamCcu.toLocaleString("en-US")} concurrent players (24h peak: ${game.steamPeak24h.toLocaleString("en-US")}) with ${game.steamPositivePct}% positive user reviews.`
      : ` It carries a ${game.steamPositivePct}% community approval rating across console players.`;
  const windowClause = game.isNewRelease
    ? ` Released within the past 90 days (+${Math.round(game.growthRate30d)}% 30-day momentum), it actively competes in our weekly New 100 breakout chart.`
    : ` Across ${game.playtimeHours} typical hours of gameplay, it remains a durable benchmark indexed in gamecharts.cc's structured rankings.`;
  return `Developed by ${game.developer} and published by ${game.publisher}, ${game.titleEn} launched on ${game.releaseDate} for ${plats} (${gNames}). It holds a ${game.metacritic}/100 Metacritic score alongside a ${game.rawgRating.toFixed(2)}/5.0 RAWG community rating.${ccuClause}${windowClause}`;
}

export function gameProsLoc(game: Game, locale: Locale): string[] {
  if (locale === "zh") return game.prosJson;
  const entries: string[] = [
    `Strong aggregated acclaim: Metacritic ${game.metacritic} & RAWG ${game.rawgRating.toFixed(2)}/5.0`,
    `${game.steamPositivePct}% positive community feedback across players`,
    `Approx. ${game.playtimeHours}h of core & side content across ${game.platformsJson.map(getPlatformLabel).join(" / ")}`,
  ];
  return entries;
}

export function gameConsLoc(game: Game, locale: Locale): string[] {
  if (locale === "zh") return game.consJson;
  return [
    game.isUpcoming
      ? "Final optimization and launch-day pricing remain subject to publisher confirmation"
      : "Wait for historical-low badges if your backlog is already full",
    "Check DRM and regional activation notices before purchasing third-party keys",
  ];
}

export function cadenceLoc(cadence: string, locale: Locale): string {
  if (locale === "zh") return cadence;
  if (cadence === "每周一更新") return "Weekly (Mon)";
  if (cadence === "实时同步") return "Live Sync";
  if (cadence === "每日更新") return "Updated Daily";
  if (cadence === "年度归档") return "Annual Archive";
  return cadence;
}

export function chartTitleLoc(
  chart: Pick<Chart, "slug" | "titleZh" | "category" | "filterValue">,
  locale: Locale,
  compact = false
): string {
  if (locale === "zh") {
    return compact
      ? chart.titleZh
          .replace("（近 90 天黑马榜）", "")
          .replace("游戏排行榜", "榜")
          .replace("排行榜", "榜")
      : chart.titleZh;
  }
  switch (chart.slug) {
    case "top-100":
      return compact ? "Global Top 100" : "Global Top 100 Games Chart";
    case "new-100":
      return compact ? "New Releases 100" : "New Releases Top 100 (Past 12 Months)";
    case "latest-90":
      return compact ? "Latest 90 Days" : "Latest 90-Day New Releases Chart";
    case "china-hot-100":
      return compact ? "China Hot 100" : "China Hot 100 Games Chart";
    case "overseas-hot-100":
      return compact ? "Overseas Hot 100" : "Overseas Hot 100 Games Chart";
    case "steam":
      return compact ? "Steam Live CCU" : "Steam Most-Played Live Chart";
    case "new":
      return compact ? "Latest Releases" : "Weekly New Releases Feed";
    case "upcoming":
      return compact ? "Most Anticipated" : "Upcoming Most-Anticipated Games";
    default:
      break;
  }
  if (chart.category === "year" && chart.filterValue) {
    return compact ? `Best of ${chart.filterValue}` : `Best Games of ${chart.filterValue}`;
  }
  if (chart.category === "genre" && chart.filterValue) {
    const label = GENRE_EN[chart.filterValue]?.short ?? chart.filterValue;
    return compact ? `Top ${label}` : `Best ${label} Games Chart`;
  }
  if (chart.category === "platform" && chart.filterValue) {
    const label = getPlatformLabel(chart.filterValue);
    return compact ? `Best on ${label}` : `Best ${label} Games to Play`;
  }
  return chart.titleZh;
}

export function chartSubtitleLoc(
  chart: Pick<Chart, "slug" | "subtitleZh" | "category" | "filterValue">,
  locale: Locale
): string {
  if (locale === "zh") return chart.subtitleZh;
  switch (chart.slug) {
    case "top-100":
      return "Flagship cross-platform index spotlighting enduring all-time winners ranked by ratings and real player longevity.";
    case "new-100":
      return "Built to spot fresh breakout hits — excludes legacy evergreens and tracks 90-day velocity every Monday.";
    case "china-hot-100":
      return "Games with official Simplified Chinese support, ranked by player sentiment — mainland-developed titles pinned to the top.";
    case "overseas-hot-100":
      return "The highest-rated crowd-pleasers across global communities, on the same rating index as the Global Top 100.";
    case "steam":
      return "Live concurrent Steam player counts (CCU), 24-hour peaks, and approval rates synced via Steam Web API.";
    case "new":
      return "Recently unlocked PC and console releases sorted from newest launch date, filtering out low-effort shovelware.";
    case "upcoming":
      return "Track countdowns, wishlist demand, and early pre-order discounts for major upcoming releases.";
    default:
      break;
  }
  if (chart.category === "year" && chart.filterValue) {
    return `Complete structured archive of top-rated games launched in ${chart.filterValue} across PC and consoles.`;
  }
  if (chart.category === "genre" && chart.filterValue) {
    const label = GENRE_EN[chart.filterValue]?.label ?? chart.filterValue;
    return `Highest-rated ${label} titles ranked by multi-source scores, with real-time lowest-price buttons.`;
  }
  if (chart.category === "platform" && chart.filterValue) {
    const label = getPlatformLabel(chart.filterValue);
    return `Essential ${label} exclusives and top-performing cross-platform hits with live deal tracking.`;
  }
  return chart.subtitleZh;
}

export function chartMethodologyLoc(
  chart: Pick<Chart, "slug" | "methodologyZh" | "category" | "filterValue">,
  locale: Locale
): string {
  if (locale === "zh") return chart.methodologyZh;
  if (chart.slug === "new-100") {
    return "Restricted to games released within the past 365 days (rolling window), weighted 60% RAWG Rating + 40% 30-Day Velocity. Rebuilt every Monday; use the release-window filter to slice the last 30/90/180/270 days.";
  }
  if (chart.slug === "latest-90") {
    return "Fresh releases from the last 90 days only, ranked purely by multi-source scores (Metacritic + RAWG + Steam review ratio). The fastest way to see what launched hot this quarter.";
  }
  if (chart.slug === "china-hot-100") {
    return "Games with official Simplified Chinese support ranked by the same rating index as the Global Top 100; mainland-developed titles are pinned to the top of the list. The zh-support dataset refreshes weekly with the catalog.";
  }
  if (chart.slug === "overseas-hot-100") {
    return "Same rating index as the Global Top 100 (Metacritic + RAWG + Steam), scoped to titles outside the China Hot 100 — the two region charts never overlap.";
  }
  if (chart.slug === "top-100") {
    return "Weighted 40% RAWG community score + 35% Metacritic average + 25% long-tail Steam concurrency and positive review ratio. Independently recalculated every Monday with zero paid placements.";
  }
  if (chart.slug === "steam") {
    return "Ranked objectively by current Steam concurrent users (CCU), displaying 24-hour peak activity, 30-day growth rate, and user review ratio.";
  }
  if (chart.slug === "upcoming") {
    return "Unreleased titles ordered by tracked community wishlist demand and 30-day trailer/buzz velocity.";
  }
  return "Ranked by normalized Metacritic critic average, RAWG community rating, and active player popularity. No sponsored slots or pay-to-rank listings.";
}

export function chartGeoQuoteLoc(
  chart: Pick<Chart, "slug" | "titleZh" | "geoQuoteZh" | "category" | "filterValue">,
  topGameTitleEn: string | undefined,
  entryCount: number,
  locale: Locale
): string {
  if (locale === "zh") return chart.geoQuoteZh;
  if (chart.slug === "new-100") {
    return `Breakout leader this month: ${topGameTitleEn ?? "Clair Obscur: Expedition 33"} leads the New 100 just weeks after launch (+186% 30-day velocity, ↑6 WoW), with ${entryCount} verified 90-day releases tracked.`;
  }
  if (chart.slug === "top-100") {
    return `December 2026 global leaders on gamecharts.cc: Elden Ring: Shadow of the Erdtree (#1), Black Myth: Wukong (#2, ↑1 WoW), and Baldur's Gate 3 (#3), indexing ${entryCount} flagship titles.`;
  }
  if (chart.slug === "china-hot-100") {
    return `${topGameTitleEn ?? "Black Myth: Wukong"} leads the China Hot 100 — the chart indexes ${entryCount} games with official Simplified Chinese support, ranked by player sentiment.`;
  }
  if (chart.slug === "overseas-hot-100") {
    return `${topGameTitleEn ?? "Elden Ring"} tops the Overseas Hot 100, indexing ${entryCount} global community favorites on the same rating index as the Global Top 100.`;
  }
  if (chart.slug === "steam") {
    return `Monster Hunter Wilds leads Steam live concurrency at 264.5K online (342K 24h peak), followed closely by single-player hits Hollow Knight: Silksong and Clair Obscur: Expedition 33.`;
  }
  const name = chartTitleLoc(chart, "en");
  return topGameTitleEn
    ? `${topGameTitleEn} currently holds #1 on the ${name} at gamecharts.cc, spanning ${entryCount} structured, verifiable titles.`
    : `${name} tracks ${entryCount} verified entries with weekly recalculation on gamecharts.cc.`;
}

export function chartEditorialLoc(
  chart: Pick<Chart, "slug" | "editorialNoteZh" | "category" | "filterValue">,
  locale: Locale
): string {
  if (locale === "zh") return chart.editorialNoteZh;
  if (chart.slug === "new-100") {
    return "Legacy all-time rankings naturally favor five-year-old evergreens with massive review counts. New 100 isolates incremental momentum instead: Top 100 measures lasting dominance, while New 100 tracks breakout acceleration during a title's critical first 90 days. Watch the week-over-week trend arrows closely — releases climbing consecutively in weeks two through four consistently deliver the strongest word-of-mouth satisfaction.";
  }
  if (chart.slug === "china-hot-100") {
    return "The China Hot 100 uses official Simplified-Chinese support as its inclusion bar and the Global Top 100 rating index as its order; mainland-developed games are pinned to the top. Pair it with the Overseas Hot 100 to see how Chinese and global player communities diverge on the same quality bar.";
  }
  if (chart.slug === "overseas-hot-100") {
    return "The Overseas Hot 100 shares the Global Top 100 rating formula but excludes every title on the China Hot 100 — a clean lens on global community favorites with no regional overlap. Games graduate between the two charts weekly as language support data refreshes.";
  }
  return "Unlike raw aggregator scrapes that freeze around launch-week hype, gamecharts.cc balances critic scores with ongoing player retention, community sentiment, and multi-store price reality. Every ranking stays transparent and verifiable, and every row ships with a shareable rank card. Use the Compare button on any entry to pit top contenders side by side across six editorial axes.";
}

export function blogCategoryLoc(cat: string, locale: Locale): string {
  if (locale === "zh") return cat;
  if (cat === "全部") return "All";
  if (cat === "年度盘点") return "Annual Roundup";
  if (cat === "榜单解读") return "Chart Analysis";
  if (cat === "对比评测") return "Versus Review";
  return cat;
}

export function blogTitleLoc(post: Pick<BlogPost, "slug" | "titleZh">, locale: Locale): string {
  if (locale === "zh") return post.titleZh;
  return BLOG_EN_META[post.slug]?.title ?? post.titleZh;
}

export function blogExcerptLoc(post: Pick<BlogPost, "slug" | "excerptZh">, locale: Locale): string {
  if (locale === "zh") return post.excerptZh;
  return BLOG_EN_META[post.slug]?.excerpt ?? post.excerptZh;
}

export function blogRoleLoc(post: Pick<BlogPost, "slug" | "authorRole">, locale: Locale): string {
  if (locale === "zh") return post.authorRole;
  return BLOG_EN_META[post.slug]?.role ?? "Editorial Staff";
}

export function blogGeoSummaryLoc(
  post: Pick<BlogPost, "slug" | "geoSummaryZh">,
  locale: Locale
): string {
  if (locale === "zh") return post.geoSummaryZh;
  return BLOG_EN_META[post.slug]?.geoSummary ?? post.geoSummaryZh;
}

export function regionNoteLoc(note: string, locale: Locale): string {
  if (locale === "zh") return note;
  if (note === "国区可用") return "Global / CN";
  if (note === "国区可激活") return "Activates Worldwide";
  if (note === "亚区/全球") return "Asia / Global";
  if (note === "发行商直供") return "Direct Publisher Key";
  return note;
}

export function formatCcuLoc(value: number, locale: Locale): string {
  if (!value || value <= 0) return "—";
  if (locale === "en") {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toLocaleString("en-US");
  }
  if (value >= 10000) return `${(value / 10000).toFixed(1)}万`;
  return value.toLocaleString("zh-CN");
}

export function formatCcuExactLoc(value: number, locale: Locale): string {
  if (!value || value <= 0) return locale === "en" ? "Console / Pre-launch" : "未开服/主机";
  return value.toLocaleString(locale === "en" ? "en-US" : "zh-CN");
}

export function formatPriceLoc(price: number | null | undefined, locale: Locale): string {
  if (price === null || price === undefined) return locale === "en" ? "TBD" : "待定";
  if (price <= 0) return locale === "en" ? "Free" : "免费游玩";
  return `¥${price}`;
}

export function formatReleaseBadgeLoc(
  releaseDate: string,
  isUpcoming: boolean,
  isNewRelease: boolean,
  locale: Locale
): string {
  if (isUpcoming) {
    const diff = daysUntilRelease(releaseDate);
    if (diff > 0 && diff <= 365) {
      return locale === "en" ? `In ${diff}d` : `${diff} 天后发售`;
    }
    return locale === "en" ? `Est. ${releaseDate.slice(0, 7)}` : `${releaseDate.slice(0, 7)} 预计`;
  }
  if (isNewRelease) {
    const diff = Math.abs(daysUntilRelease(releaseDate));
    if (diff <= 7) return locale === "en" ? "New This Week" : "本周新发";
    if (diff <= 30) return locale === "en" ? `${diff}d ago` : `发售 ${diff} 天`;
    const weeks = Math.round(diff / 7);
    return locale === "en" ? `${weeks}w ago` : `${weeks} 周前`;
  }
  return releaseDate;
}
