// Rebuild top-100 & new-100 charts to full 100 entries from the game pool.
// Usage: node tools/rebuild-charts.mjs [--dry-run]
// Score = 0.5*normalized(meta) + 0.3*normalized(rawg) + 0.2*normalized(steam%); recency bonus for new-100.
import { readFileSync, writeFileSync } from "node:fs";

const DRY = process.argv.includes("--dry-run");
const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const charts = JSON.parse(readFileSync("src/data/charts.json", "utf8"));
const entries = JSON.parse(readFileSync("src/data/chart_entries.json", "utf8"));
const zhSet = new Set(JSON.parse(readFileSync("src/data/zh-supported.json", "utf8")));

const norm = (v, lo, hi) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
const score = (g) => {
  const meta = g.metacritic ?? (g.rawgRating ? Math.round(g.rawgRating * 20) : 55);
  const rawg = g.rawgRating ?? 3.2;
  const steam = g.steamPositivePct ?? 70;
  return 0.5 * norm(meta, 60, 100) + 0.3 * norm(rawg, 3, 5) + 0.2 * norm(steam, 55, 100);
};
const daysAgo = (iso) => (Date.now() - new Date(iso).getTime()) / 86400000;

const ranked = games
  .map((g) => ({ g, s: score(g) }))
  .sort((a, b) => b.s - a.s);

// top-100: global best regardless of date (exclude future releases)
const top100 = ranked.filter((x) => !x.g.releaseDate || daysAgo(x.g.releaseDate) > 0).slice(0, 100);

// new-100: released within 365 days, weighted toward recency
const news = games
  .filter((g) => g.releaseDate && daysAgo(g.releaseDate) > 0 && daysAgo(g.releaseDate) < 365)
  .map((g) => ({ g, s: score(g) * (1 + 0.45 * (1 - daysAgo(g.releaseDate) / 365)) }))
  .sort((a, b) => b.s - a.s)
  .slice(0, 100);

// latest-90: released within 90 days, pure quality-buzz score (no recency bias needed — all fresh)
const latest = games
  .filter((g) => g.releaseDate && daysAgo(g.releaseDate) > 0 && daysAgo(g.releaseDate) < 90)
  .map((g) => ({ g, s: score(g) }))
  .sort((a, b) => b.s - a.s)
  .slice(0, 100);

// china-hot-100: official Simplified Chinese support, mainland-developed pinned to top
const isCnDev = (g) => /Game Science|S-GAME|灵游坊/i.test(g.developer || "");
const zhRanked = ranked.filter((x) => zhSet.has(x.g.slug));
const chinaHot = [...zhRanked.filter((x) => isCnDev(x.g)), ...zhRanked.filter((x) => !isCnDev(x.g))].slice(0, 100);

// overseas-hot-100: complement of china-hot-100 (same rating index, no zh-supported overlap)
const overseasHot = ranked.filter((x) => !zhSet.has(x.g.slug)).slice(0, 100);

console.log(`pool: ${games.length} games | top100: ${top100.length} | new100: ${news.length} | china: ${chinaHot.length} | overseas: ${overseasHot.length}`);

function syncChart(slug, list) {
  const chart = charts.find((c) => c.slug === slug);
  if (!chart) throw new Error(`chart ${slug} not found`);
  const before = entries.filter((e) => e.chartId === chart.id).length;
  const keep = entries.filter((e) => e.chartId !== chart.id);
  const added = list.map((x, i) => ({
    id: `${chart.id}-r${i + 1}`,
    chartId: chart.id,
    gameId: x.g.id,
    rank: i + 1,
    noteZh: "",
    updatedAt: new Date().toISOString().slice(0, 10),
  }));
  if (!DRY) {
    entries.length = 0;
    entries.push(...keep, ...added);
  }
  console.log(`${slug}: ${added.length} entries (was ${before})`);
  return added.length;
}

// Year charts: released in that calendar year, ranked by score
const yearCharts = ["2024", "2025", "2026"];
// Genre charts: by site genre slug
const genreCharts = ["rpg", "action", "indie", "open-world", "strategy", "simulation", "roguelike", "shooter", "adventure", "racing"];
// Platform charts: by platform keyword
const platformCharts = ["pc", "playstation", "xbox", "switch"];

function byYear(y) {
  return ranked.filter((x) => x.g.releaseDate && x.g.releaseDate.startsWith(y)).slice(0, 100);
}
function byGenre(slug) {
  return ranked.filter((x) => (x.g.genresJson || []).includes(slug)).slice(0, 100);
}
function byPlatform(slug) {
  return ranked.filter((x) => (x.g.platformsJson || []).some((p) => p.includes(slug))).slice(0, 100);
}

let summary;
if (!DRY) {
  const before = { top: entries.filter((e) => e.chartId === charts.find((c) => c.slug === "top-100").id).length, neu: entries.filter((e) => e.chartId === charts.find((c) => c.slug === "new-100").id).length };
  syncChart("top-100", top100);
  syncChart("new-100", news);
  syncChart("latest-90", latest);
  syncChart("china-hot-100", chinaHot);
  syncChart("overseas-hot-100", overseasHot);
  for (const y of yearCharts) syncChart(y, byYear(y));
  for (const gslug of genreCharts) syncChart(`genre-${gslug}`, byGenre(gslug));
  for (const pslug of platformCharts) syncChart(`platform-${pslug}`, byPlatform(pslug));
  writeFileSync("src/data/chart_entries.json", JSON.stringify(entries, null, 2) + "\n");
  console.log(`before: top=${before.top}, new=${before.neu} | after: top=100, new=100 (if pools allow)`);
} else {
  console.log(`[dry-run] would set top-100 -> ${top100.length}, new-100 -> ${news.length}`);
  for (const y of yearCharts) console.log(`  ${y}: ${byYear(y).length} candidates`);
  for (const gslug of genreCharts) console.log(`  genre-${gslug}: ${byGenre(gslug).length} candidates`);
  for (const pslug of platformCharts) console.log(`  platform-${pslug}: ${byPlatform(pslug).length} candidates`);
  console.log("top5:", top100.slice(0, 5).map((x) => `${x.g.titleEn}(${x.s.toFixed(3)})`).join(" | "));
  console.log("new5:", news.slice(0, 5).map((x) => `${x.g.titleEn}(${x.s.toFixed(3)})`).join(" | "));
  console.log("china5:", chinaHot.slice(0, 5).map((x) => `${x.g.titleEn}(${x.s.toFixed(3)})`).join(" | "));
  console.log("overseas5:", overseasHot.slice(0, 5).map((x) => `${x.g.titleEn}(${x.s.toFixed(3)})`).join(" | "));
}
