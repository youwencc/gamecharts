// Import a curated list of consensus classics missing from the pool, via RAWG search.
// Each row gets the same shape expand-catalog produces; cover via RAWG bg_image -> covers/<slug>.jpg.
// Usage: RAWG_API_KEY=xxx node tools/import-classics.mjs [--dry-run]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const DRY = process.argv.includes("--dry-run");
const API_KEY = process.env.RAWG_API_KEY || "";
if (!API_KEY && !DRY) { console.error("RAWG_API_KEY required"); process.exit(1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// [search term, zh title hint] — consensus all-time greats, from Metacritic 90+/GOTY tables
const WANT = [
  "grand theft auto v",
  "portal 2",
  "hogwarts legacy",
  "terraria",
  "minecraft",
  "counter-strike 2",
  "valorant",
  "the legend of zelda: tears of the kingdom",
  "crusader kings iii",
  "cities: skylines",
  "factorio",
  "it takes two",
  "nioh 2",
  "titanfall 2",
  "super mario bros. wonder",
  "the last of us part ii",
  "god of war ragnarok",
];

const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const titles = games.map((g) => g.titleEn.toLowerCase());
const nextId = Math.max(...games.map((g) => g.id)) + 1;

const fetchJson = async (url) => {
  const r = await fetch(url, {
    headers: { "User-Agent": "gamecharts/1.0" },
    signal: AbortSignal.timeout(15000),
    ...(process.env.HTTP_PROXY || process.env.HTTPS_PROXY
      ? { dispatcher: new (await import("undici")).ProxyAgent(process.env.HTTPS_PROXY || process.env.HTTP_PROXY) }
      : {}),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

let added = 0, id = nextId;
for (const term of WANT) {
  try {
    const res = await fetchJson(`https://api.rawg.io/api/games?search=${encodeURIComponent(term)}&page_size=3&key=${API_KEY}`);
    const hit = (res.results || []).find((x) => x.name.toLowerCase().includes(term.split(":")[0].toLowerCase().slice(0, 10)));
    if (!hit) { console.log(`SKIP  ${term}: no rawg hit`); continue; }
    // skip if a similar title already exists
    if (titles.some((t) => t.includes(hit.name.toLowerCase().slice(0, 18)))) { console.log(`DUP   ${term}: pool has ${hit.name}`); continue; }
    const detail = await fetchJson(`https://api.rawg.io/api/games/${hit.id}?key=${API_KEY}`);
    await sleep(350);
    const row = {
      id,
      slug: detail.slug,
      titleZh: detail.name,
      titleEn: detail.name,
      summaryZh: "",
      editorialVerdict: "",
      prosJson: [],
      consJson: [],
      coverImage: detail.background_image ? `/images/covers/${detail.slug}.jpg` : "/images/cover-fallback.jpg",
      coverPosition: "center",
      releaseDate: detail.released || "",
      developer: (detail.developers?.[0]?.name) || "",
      publisher: (detail.publishers?.[0]?.name) || "",
      genresJson: (detail.genres || []).map((x) => x.slug).slice(0, 4),
      platformsJson: (detail.platforms || []).map((x) => x.platform.slug).slice(0, 5),
      rawgRating: detail.rating || 0,
      metacritic: detail.metacritic || 0,
      steamPositivePct: 0,
      rawgId: detail.id,
      addedAt: new Date().toISOString().slice(0, 10),
    };
    if (!DRY) {
      games.push(row);
      if (detail.background_image) {
        mkdirSync("public/images/covers", { recursive: true });
        const img = await fetch(detail.background_image, {
          signal: AbortSignal.timeout(20000),
          ...(process.env.HTTP_PROXY || process.env.HTTPS_PROXY
            ? { dispatcher: new (await import("undici")).ProxyAgent(process.env.HTTPS_PROXY || process.env.HTTP_PROXY) }
            : {}),
        });
        writeFileSync(join("public/images/covers", `${detail.slug}.jpg`), Buffer.from(await img.arrayBuffer()));
      }
    }
    console.log(`ADD   ${detail.slug}: meta=${row.metacritic} rating=${row.rawgRating}`);
    added++; id++;
    await sleep(400);
  } catch (e) {
    console.log(`FAIL  ${term}: ${e.message}`);
  }
}
if (!DRY && added > 0) writeFileSync("src/data/games.json", JSON.stringify(games, null, 2) + "\n");
console.log(`imported: ${added}`);
