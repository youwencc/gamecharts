// Generate src/data/search-index.json from games/charts/deals/blog data.
// Usage: node tools/gen-search-index.mjs   (auto-runs before `next build`)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = (f) => JSON.parse(readFileSync(join(ROOT, "src", "data", f), "utf8"));

const games = DATA("games.json");
const charts = DATA("charts.json");
const deals = DATA("deals.json");

// best current price per game
const bestPrice = new Map();
for (const d of deals) {
  const prev = bestPrice.get(d.gameId);
  if (!prev || d.currentPrice < prev) bestPrice.set(d.gameId, d.currentPrice);
}

const GENRE_ZH = {
  rpg: "角色扮演",
  action: "动作",
  indie: "独立",
  "open-world": "开放世界",
  strategy: "策略",
  simulation: "模拟",
  roguelike: "肉鸽",
  shooter: "射击",
  adventure: "冒险",
  racing: "竞速",
};

function pickGames(g) {
  const price = bestPrice.get(g.id);
  return {
    type: "game",
    title: g.titleZh,
    subtitle: `${g.titleEn} · Meta ${g.metacritic} · RAWG ${g.rawgRating.toFixed(1)}${
      price ? ` · ¥${price}` : ""
    }`,
    href: `/games/${g.slug}`,
    haystack: [g.titleZh, g.titleEn, g.slug, g.developer, g.publisher, ...(g.genresZhJson ?? []), ...(g.genresJson ?? [])]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  };
}

function pickCharts(c) {
  return {
    type: "chart",
    title: c.titleZh,
    subtitle: c.subtitleZh,
    href: `/charts/${c.slug}`,
    haystack: [c.titleZh, c.titleEn ?? "", c.slug, c.subtitleZh ?? ""].filter(Boolean).join(" ").toLowerCase(),
  };
}

const index = [
  ...games.map(pickGames),
  ...charts.map(pickCharts),
];

const out = join(ROOT, "public", "search-index.json");
writeFileSync(out, JSON.stringify({ entries: index }), "utf8");
console.log(`search-index: ${index.length} entries (games ${games.length} + charts ${charts.length})`);
