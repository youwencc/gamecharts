// Backfill gameplay screenshots for every game in games.json.
// Fetches RAWG /games/<slug> (slug equals RAWG slug for catalog entries),
// downloads up to 4 short_screenshots (index 0 = cover duplicate, skipped)
// into public/images/screenshots/<slug>-<rawgShotId>.jpg, and sets
// screenshotsJson on the game row. Existing complete entries are skipped so
// re-runs are incremental.
// Usage:
//   node tools/backfill-screenshots.mjs            # full run (skips done games)
//   node tools/backfill-screenshots.mjs --force    # refetch even if present
//   node tools/backfill-screenshots.mjs --only=slug-a,slug-b
//   node tools/backfill-screenshots.mjs --dry-run
import "dotenv/config";
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GAMES_JSON = join(ROOT, "src", "data", "games.json");
const SHOTS_DIR = join(ROOT, "public", "images", "screenshots");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const onlyArg = args.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? onlyArg.slice(7).split(",") : null;
const API_KEY = process.env.RAWG_API_KEY || "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rawgDetail(slug) {
  const res = await fetch(`https://api.rawg.io/api/games/${slug}?key=${API_KEY}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`RAWG HTTP ${res.status}`);
  return res.json();
}

async function downloadScreenshot(url, destFile) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`screenshot HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) throw new Error(`screenshot too small (${buf.length}B)`);
  writeFileSync(destFile, buf);
  return buf.length;
}

async function main() {
  if (!DRY_RUN && !API_KEY) {
    console.error("RAWG_API_KEY is required (get a free key at https://rawg.io/apidocs).");
    process.exit(1);
  }

  const games = JSON.parse(readFileSync(GAMES_JSON, "utf8"));
  const targets = ONLY ? games.filter((g) => ONLY.includes(g.slug)) : games;
  const pending = FORCE
    ? targets
    : targets.filter((g) => !Array.isArray(g.screenshotsJson) || g.screenshotsJson.length === 0);
  console.log(
    `backfill-screenshots: ${pending.length}/${games.length} games need shots | mode=${DRY_RUN ? "DRY-RUN" : "APPLY"}${FORCE ? " (force)" : ""}`
  );

  if (!DRY_RUN) mkdirSync(SHOTS_DIR, { recursive: true });

  let applied = 0;
  let skipped = 0;
  let failed = 0;

  for (const game of pending) {
    const label = `${game.slug} (${game.titleEn})`;
    try {
      const detail = await rawgDetail(game.slug);
      if (!detail) {
        console.log(`SKIP  ${label}: no RAWG entry`);
        skipped++;
        continue;
      }

      const shots = (detail.short_screenshots || []).slice(1, 5);
      if (!shots.length) {
        console.log(`SKIP  ${label}: RAWG has no screenshots`);
        skipped++;
        continue;
      }

      const paths = [];
      let bytes = 0;
      for (const s of shots) {
        const webPath = `/images/screenshots/${game.slug}-${s.id}.jpg`;
        if (DRY_RUN) {
          paths.push(webPath);
          continue;
        }
        try {
          bytes += await downloadScreenshot(s.image, join(SHOTS_DIR, `${game.slug}-${s.id}.jpg`));
          paths.push(webPath);
          await sleep(250);
        } catch (err) {
          // Drop failed shots so pages never render broken images.
        }
      }

      if (!paths.length) {
        console.log(`FAIL  ${label}: all screenshot downloads failed`);
        failed++;
        continue;
      }

      game.screenshotsJson = paths;
      applied++;
      console.log(
        `OK    ${label}: +${paths.length} shots${bytes ? ` (${Math.round(bytes / 1024)}KB)` : ""}`
      );
      await sleep(1200); // RAWG polite rate: ~1 req/s sustained
    } catch (err) {
      console.error(`FAIL  ${label}: ${err.message}`);
      failed++;
    }
  }

  if (!DRY_RUN) writeFileSync(GAMES_JSON, JSON.stringify(games, null, 2) + "\n");
  console.log(`done. applied=${applied} skipped=${skipped} failed=${failed}`);
}

main();
