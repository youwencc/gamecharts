// Import real Steam player reviews (schinese) for games lacking imported rows.
// games.slug -> Steam appid via RAWG detail stores[].url, storesearch fallback.
// Import state lives in src/data/steam-review-import.json so re-runs are
// incremental (like rawg-imported-ids.json). Rows are appended to
// user_reviews.json in the existing shape; rating is derived from review
// polarity + helpful votes (Steam has no 1-10 score).
// Usage:
//   node tools/backfill-steam-reviews.mjs              # incremental run
//   node tools/backfill-steam-reviews.mjs --only=slug-a,slug-b
//   node tools/backfill-steam-reviews.mjs --retry-failed
//   node tools/backfill-steam-reviews.mjs --dry-run
import "dotenv/config";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REVIEWS_PATH = join(ROOT, "src", "data", "user_reviews.json");
const STATE_PATH = join(ROOT, "src", "data", "steam-review-import.json");
const API_KEY = process.env.RAWG_API_KEY || "";
const MAX_PER_GAME = 5;

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const RETRY = args.includes("--retry-failed");
const onlyArg = args.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? onlyArg.slice(7).split(",") : null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const games = JSON.parse(readFileSync(join(ROOT, "src", "data", "games.json"), "utf8"));
const reviews = JSON.parse(readFileSync(REVIEWS_PATH, "utf8"));
const state = existsSync(STATE_PATH) ? JSON.parse(readFileSync(STATE_PATH, "utf8")) : {};
let nextId = Math.max(0, ...reviews.map((r) => r.id)) + 1;

async function rawgAppid(slug) {
  const res = await fetch(`https://api.rawg.io/api/games/${slug}?key=${API_KEY}`);
  if (!res.ok) return 0;
  const detail = await res.json();
  const steam = (detail.stores || []).find(
    (s) => s.store && (s.store.id === 1 || s.store.slug === "steam")
  );
  const m = steam && steam.url ? steam.url.match(/\/app\/(\d+)/) : null;
  return m ? Number(m[1]) : 0;
}

async function steamSearchAppid(title) {
  const res = await fetch(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(title)}&cc=us&l=english`,
    { signal: AbortSignal.timeout(15000) }
  );
  if (!res.ok) return 0;
  const j = await res.json();
  return (j.items || [])[0] ? Number(j.items[0].id) : 0;
}

// Steam reviews carry no 1-10 score; derive one from polarity + helpful votes.
const toRating = (votedUp, votesUp) => (votedUp ? (votesUp >= 50 ? 9 : 8) : votesUp >= 20 ? 2 : 3);

let added = 0, noSteam = 0, failed = 0;
const targets = ONLY ? games.filter((g) => ONLY.includes(g.slug)) : games;
console.log(
  `backfill-steam-reviews: ${targets.length} games | mode=${DRY ? "DRY-RUN" : "APPLY"}${RETRY ? " (retry-failed)" : ""}`
);

for (const g of targets) {
  const prev = state[g.slug];
  if (prev) {
    if (!RETRY) continue;
    if (prev.appid) continue; // retry pass only re-attempts lookup failures
  }
  try {
    let appid = prev ? prev.appid : 0;
    if (!appid) {
      appid = await rawgAppid(g.slug);
      await sleep(1100); // RAWG polite rate
      if (!appid) {
        appid = await steamSearchAppid(g.titleEn);
        await sleep(400);
      }
    }
    if (!appid) {
      state[g.slug] = { appid: 0, importedAt: new Date().toISOString() };
      noSteam++;
      console.log(`SKIP  ${g.slug}: no Steam appid`);
      continue;
    }
    const res = await fetch(
      `https://store.steampowered.com/api/appreviews/${appid}?json=1&language=schinese&filter=helpful&review_type=all&purchase_type=steam&num_per_page=${MAX_PER_GAME}`,
      { signal: AbortSignal.timeout(15000) }
    );
    await sleep(400);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const j = await res.json();
    const rows = [];
    for (const rv of j.reviews || []) {
      const comment = (rv.review || "").trim().slice(0, 480);
      if (comment.length < 6) continue;
      rows.push({
        id: nextId++,
        gameId: g.id,
        userId: null,
        authorName: `Steam玩家${String(rv.author?.steamid || "").slice(-4) || "?"}`,
        rating: toRating(rv.voted_up, rv.votes_up || 0),
        platform: "PC",
        playtimeHours: Math.round((rv.author?.playtime_forever || 0) / 60),
        commentZh: comment,
        helpfulCount: rv.votes_up || 0,
        createdAt: new Date((rv.timestamp_created || 0) * 1000).toISOString(),
      });
    }
    state[g.slug] = { appid, importedAt: new Date().toISOString() };
    if (!rows.length) {
      console.log(`SKIP  ${g.slug}: app ${appid} has no usable zh reviews`);
      continue;
    }
    if (!DRY) reviews.push(...rows);
    added += rows.length;
    console.log(`OK    ${g.slug} (app ${appid}): +${rows.length} reviews`);
  } catch (e) {
    failed++;
    if (failed <= 5) console.log(`FAIL  ${g.slug}: ${e.message}`);
  }
}

if (!DRY) {
  writeFileSync(REVIEWS_PATH, JSON.stringify(reviews, null, 2) + "\n");
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + "\n");
}
console.log(`done: reviews +${added}, noSteam ${noSteam}, failed ${failed}${DRY ? " (dry-run)" : ""}`);
