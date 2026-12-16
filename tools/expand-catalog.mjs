// Expand games.json with real games pulled from RAWG catalog listings.
// Usage:
//   RAWG_API_KEY=xxx node tools/expand-catalog.mjs --count=500
//   node tools/expand-catalog.mjs --count=20 --dry-run
//   node tools/expand-catalog.mjs --selftest        # offline row-shape check
//
// Options:
//   --count=N       how many new games to add this run (default 100)
//   --min-meta=N    skip candidates whose metacritic (real or score-mapped) < N
//   --max-meta=N    skip candidates whose metacritic (real or score-mapped) > N
//   --order=KEY     RAWG list ordering: -metacritic (default) | -added | -released
//   --dry-run       preview only, writes nothing
//   --selftest      build one synthetic row offline and diff keys vs games.json
//
// Behavior:
// - Pages RAWG /api/games (page_size=40) and imports titles not seen before.
//   Imported RAWG ids are tracked in src/data/rawg-imported-ids.json so
//   re-runs never duplicate rows; existing slugs are also skipped.
// - Real fields from RAWG: releaseDate, rawgRating, metacritic (when RAWG
//   has one), genres/platforms/tags (mapped to the site taxonomy),
//   wishlistCount (= RAWG "added"), cover download to
//   public/images/covers/<slug>.jpg (bad/small images fall back to an
//   existing cover of the same site genre).
// - Score-mapped estimates (documented, editable): steam numbers stay 0;
//   when RAWG has no metacritic score it is derived from the RAWG rating
//   (rating*20); scoresRadarJson follows the same mapping. zh summary,
//   verdict, pros and cons are template-generated and carry a 【待编辑】
//   marker so the editorial pass can find them (see docs/deployment.md §2).
// - Every request is spaced 350ms apart (RAWG free tier ~20k req/month;
//   500 games ≈ 1000+ requests: 1 detail + 1 cover each + ~13 list pages).
import "dotenv/config";
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GAMES_JSON = join(ROOT, "src", "data", "games.json");
const IMPORTED_JSON = join(ROOT, "src", "data", "rawg-imported-ids.json");
const COVERS_DIR = join(ROOT, "public", "images", "covers");
const SHOTS_DIR = join(ROOT, "public", "images", "screenshots");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const SELFTEST = args.includes("--selftest");
const numArg = (name, dflt) => {
  const a = args.find((x) => x.startsWith(`--${name}=`));
  return a ? Number(a.slice(name.length + 3)) : dflt;
};
  const COUNT = Math.max(1, numArg("count", 100));
  const MIN_META = numArg("min-meta", 0);
  const MAX_META = numArg("max-meta", 0);
  const DATES = args.find((x) => x.startsWith("--dates="))?.slice(8) || "";
  const GENRE = args.find((x) => x.startsWith("--genre="))?.slice(8) || "";
const ORDER = args.find((x) => x.startsWith("--order="))?.slice(8) || "-metacritic";
const API_KEY = process.env.RAWG_API_KEY || "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// RAWG genre/tag slug -> site genre slug (src/lib/constants.ts GENRES)
const GENRE_MAP = {
  "role-playing-games-rpg": "rpg",
  action: "action",
  adventure: "adventure",
  indie: "indie",
  strategy: "strategy",
  simulation: "simulation",
  shooter: "shooter",
  racing: "racing",
};
const GENRE_ZH = {
  rpg: "角色扮演 RPG",
  action: "动作冒险",
  indie: "独立精品",
  "open-world": "开放世界",
  strategy: "策略战棋",
  simulation: "模拟经营",
  roguelike: "肉鸽 Roguelike",
  shooter: "射击战术",
  adventure: "叙事冒险",
  racing: "竞速驾驶",
};
// RAWG platform slug -> site platform slug (src/lib/constants.ts PLATFORMS)
function mapPlatform(slug) {
  if (!slug) return null;
  if (slug === "pc") return "pc";
  if (slug.startsWith("playstation")) return "playstation";
  if (slug.startsWith("xbox")) return "xbox";
  if (slug === "nintendo" || slug.startsWith("switch")) return "switch";
  return null;
}

function mapGenres(detail) {
  const slugs = new Set();
  for (const g of detail.genres || []) {
    const mapped = GENRE_MAP[g.slug];
    if (mapped) slugs.add(mapped);
  }
  for (const t of detail.tags || []) {
    if (t.slug === "open-world") slugs.add("open-world");
    if (t.slug === "roguelike" || t.slug === "roguelite") slugs.add("roguelike");
  }
  return [...slugs];
}

function mapPlatforms(detail) {
  const slugs = new Set();
  for (const p of detail.platforms || []) {
    const mapped = mapPlatform(p.platform?.slug);
    if (mapped) slugs.add(mapped);
  }
  if (slugs.size === 0) slugs.add("pc");
  return [...slugs];
}

function fallbackCover(existingGames, genreSlugs) {
  for (const genre of genreSlugs) {
    const hit = existingGames.find((g) => g.genresJson.includes(genre));
    if (hit) return hit.coverImage;
  }
  return existingGames[0]?.coverImage || "/images/cover-wukong.jpg";
}

function buildRow(detail, existingGames, ts) {
  const rating = Number((detail.rating || 0).toFixed(2));
  const mc = detail.metacritic ?? Math.round(rating * 20);
  const base = Math.min(99, Math.max(55, mc));
  const genreSlugs = mapGenres(detail);
  if (genreSlugs.length === 0) genreSlugs.push("action");
  const genreZh = genreSlugs.map((s) => GENRE_ZH[s] || s);
  const platforms = mapPlatforms(detail);
  const released = detail.released || null;
  const today = new Date().toISOString().slice(0, 10);

  // slug: RAWG slug is already kebab-case; guarantee uniqueness
  let slug = (detail.slug || detail.name || "game").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const taken = new Set(existingGames.map((g) => g.slug));
  if (taken.has(slug)) {
    let n = 2;
    while (taken.has(`${slug}-${n}`)) n++;
    slug = `${slug}-${n}`;
  }

  return {
    id: Math.max(...existingGames.map((g) => g.id)) + 1,
    slug,
    titleZh: detail.name, // zh title pending editorial pass
    titleEn: detail.name,
    coverImage: `/images/covers/${slug}.jpg`,
    coverPosition: "center center",
    releaseDate: released || today,
    releaseYear: released ? Number(released.slice(0, 4)) : new Date().getFullYear(),
    developer: detail.developers?.[0]?.name || "未知",
    publisher: detail.publishers?.[0]?.name || "未知",
    rawgRating: rating,
    metacritic: mc,
    steamPositivePct: Math.round(rating * 20), // estimate until Steam sync
    steamCcu: 0,
    steamPeak24h: 0,
    growthRate30d: 0,
    isNewRelease: !!released && today <= released, // first 90 days window refined at build
    isUpcoming: !released || released > today,
    summaryZh: `《${detail.name}》${released ? `于 ${released} 发售` : "发售日期待公布"}，${genreZh.join("、")}品类作品。RAWG 玩家评分 ${rating}/5（${detail.added || 0} 人收藏${detail.ratings_count ? `，${detail.ratings_count} 条评分` : ""}），媒体与玩家综合数据见下方评分区。本条目由 RAWG 目录同步生成，中文编辑点评与优缺点待编辑补全。【待编辑】`,
    editorialVerdict: `RAWG 玩家口碑 ${rating}/5${detail.metacritic ? `，Metacritic ${detail.metacritic}` : ""}。中文编辑点评待补全。【待编辑】`,
    prosJson: [
      `RAWG 玩家评分 ${rating}/5（${detail.ratings_count || 0} 条评分）`,
      detail.metacritic ? `Metacritic 媒体均分 ${detail.metacritic}` : `目录热度 ${detail.added || 0} 人收藏`,
      ...genreZh.slice(0, 1).map((z) => `${z}品类代表作`),
    ],
    consJson: ["中文编辑点评待补全（本条目由 RAWG 目录同步生成）【待编辑】"],
    genresJson: genreSlugs,
    genresZhJson: genreZh,
    platformsJson: platforms,
    tagsJson: (detail.tags || []).slice(0, 8).map((t) => t.name),
    screenshotsJson: (detail.short_screenshots || []).slice(1, 5).map((s) => `/images/screenshots/${slug}-${s.id}.jpg`),
    playtimeHours: 30,
    scoresRadarJson: {
      gameplay: base,
      visuals: Math.max(55, base - 2),
      story: Math.max(55, base - 4),
      replayability: Math.max(55, base - 3),
      audio: Math.max(55, base - 2),
      value: Math.max(55, base - 1),
    },
    wishlistCount: detail.added || 0,
    createdAt: ts,
    updatedAt: ts,
  };
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`RAWG HTTP ${res.status}`);
  return res.json();
}

async function downloadCover(url, destFile) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`cover HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 5000) throw new Error(`cover too small (${buf.length}B)`);
  writeFileSync(destFile, buf);
  return buf.length;
}

async function downloadScreenshot(url, destFile) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`screenshot HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) throw new Error(`screenshot too small (${buf.length}B)`);
  writeFileSync(destFile, buf);
  return buf.length;
}

function selftest() {
  const games = JSON.parse(readFileSync(GAMES_JSON, "utf8"));
  const fixture = {
    id: 999, slug: "fixture-game", name: "Fixture Game", released: "2025-06-01",
    rating: 4.31, metacritic: null, added: 12345, ratings_count: 678,
    genres: [{ slug: "role-playing-games-rpg" }, { slug: "adventure" }],
    platforms: [{ platform: { slug: "pc" } }, { platform: { slug: "playstation5" } }],
    tags: [{ slug: "open-world", name: "Open World" }, { slug: "roguelike", name: "Roguelike" }],
    developers: [{ name: "Fixture Dev" }], publishers: [{ name: "Fixture Pub" }],
  };
  const row = buildRow(fixture, games, games[0].createdAt);
  const want = Object.keys(games[0]).sort().join(",");
  const got = Object.keys(row).sort().join(",");
  console.log("key-parity:", want === got ? "OK" : `MISMATCH\n want=${want}\n got =${got}`);
  console.log("sample-row:", JSON.stringify(row, null, 2));
}

async function main() {
  if (SELFTEST) return selftest();

  if (!DRY_RUN && !API_KEY) {
    console.error("RAWG_API_KEY is required (get a free key at https://rawg.io/apidocs).");
    console.error("Tip: run with --dry-run first to preview candidates without a key.");
    process.exit(1);
  }

  const games = JSON.parse(readFileSync(GAMES_JSON, "utf8"));
  const imported = existsSync(IMPORTED_JSON)
    ? new Set(JSON.parse(readFileSync(IMPORTED_JSON, "utf8")))
    : new Set();
  const existingSlugs = new Set(games.map((g) => g.slug));

  console.log(
    `expand-catalog: current=${games.length} target=+${COUNT} order=${ORDER} min-meta=${MIN_META} | mode=${DRY_RUN ? "DRY-RUN" : "APPLY"}`
  );
  if (!DRY_RUN) {
    mkdirSync(COVERS_DIR, { recursive: true });
    mkdirSync(SHOTS_DIR, { recursive: true });
  }

  const ts = new Date().toISOString();
  let added = 0, failed = 0, scanned = 0, page = 1;
  const newIds = [];

  while (added < COUNT && page <= 100) {
    let list;
    try {
      let q = `https://api.rawg.io/api/games?key=${API_KEY}&ordering=${ORDER}&page_size=40&page=${page}`;
      if (DATES) q += `&dates=${DATES}`;
      if (GENRE) q += `&genres=${GENRE}`;
      list = await fetchJson(q);
    } catch (err) {
      console.error(`FAIL  list page ${page}: ${err.message}`);
      failed++;
      break;
    }
    await sleep(350);

    for (const hit of list.results || []) {
      if (added >= COUNT) break;
      scanned++;
      if (imported.has(hit.id) || existingSlugs.has(hit.slug)) continue;

      try {
        const detail = await fetchJson(
          `https://api.rawg.io/api/games/${hit.id}?key=${API_KEY}`
        );
        await sleep(350);
          const meta = detail.metacritic ?? Math.round((detail.rating || 0) * 20);
          if (MIN_META && meta < MIN_META) continue;
          if (MAX_META && meta > MAX_META) continue;

        const row = buildRow(detail, games, ts);
        const label = `${row.slug} (${detail.name})`;
        let coverBytes = 0;
        if (detail.background_image) {
          if (DRY_RUN) {
            console.log(`ADD   ${label}: cover download skipped in dry-run`);
          } else {
            try {
              coverBytes = await downloadCover(
                detail.background_image,
                join(COVERS_DIR, `${row.slug}.jpg`)
              );
              await sleep(350);
            } catch (err) {
              row.coverImage = fallbackCover(games, row.genresJson);
              console.log(`WARN  ${label}: cover fallback (${err.message}) -> ${row.coverImage}`);
            }
          }
        } else {
          row.coverImage = fallbackCover(games, row.genresJson);
        }

        // Gameplay screenshots: download up to 4 RAWG short_screenshots
        // (index 0 = cover art duplicate, skip it) into SHOTS_DIR.
        let shotBytes = 0;
        const shots = (detail.short_screenshots || []).slice(1, 5);
        for (const s of shots) {
          if (DRY_RUN) break;
          try {
            shotBytes += await downloadScreenshot(
              s.image,
              join(SHOTS_DIR, `${row.slug}-${s.id}.jpg`)
            );
            await sleep(300);
          } catch (err) {
            // Drop failed shots so pages never render broken images.
            row.screenshotsJson = row.screenshotsJson.filter(
              (p) => p !== `/images/screenshots/${row.slug}-${s.id}.jpg`
            );
          }
        }

        games.push(row);
        existingSlugs.add(row.slug);
        imported.add(detail.id);
        newIds.push(detail.id);
        added++;
        console.log(
          `ADD   ${label}: rating=${row.rawgRating} meta=${row.metacritic} genres=[${row.genresJson.join(",")}]${coverBytes ? ` cover=${Math.round(coverBytes / 1024)}KB` : ""}`
        );
      } catch (err) {
        console.error(`FAIL  candidate ${hit.slug}: ${err.message}`);
        failed++;
        await sleep(350);
      }
    }

    if (!list.next) break; // catalog exhausted
    page++;
  }

  if (!DRY_RUN && added > 0) {
    writeFileSync(GAMES_JSON, JSON.stringify(games, null, 2) + "\n");
    writeFileSync(IMPORTED_JSON, JSON.stringify([...imported].sort((a, b) => a - b)));
    console.log(`games.json written (${games.length} rows, +${added}).`);
    console.log(`rawg-imported-ids.json written (${imported.size} ids).`);
  }
  console.log(
    `done. added=${added} scanned=${scanned} failed=${failed} total=${games.length}${
      DRY_RUN ? " (dry-run, nothing written)" : ""
    }`
  );
  if (!DRY_RUN && added > 0) {
    console.log("next: npm run build   # sitemap and game pages pick up new rows automatically");
  }
}

main();
