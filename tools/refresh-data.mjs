// Refresh games.json with real RAWG data and download real cover images.
// Usage:
//   node tools/refresh-data.mjs --dry-run          # preview changes, write nothing
//   RAWG_API_KEY=xxx node tools/refresh-data.mjs   # apply for all games
//   node tools/refresh-data.mjs --only=slug1,slug2 # limit to specific slugs
//
// Behavior:
// - Search RAWG by exact English title; only exact (case-insensitive) matches
//   are applied. Fictional seed titles (no RAWG match) are skipped with a
//   warning and keep their current data.
// - Updated fields: releaseDate, rawgRating (0-5), metacritic, coverImage,
//   screenshotsJson (up to 4 gameplay screenshots per game).
//   Site-authored fields (genres, editorial text, deals) are never touched.
// - Covers are saved to public/images/covers/<slug>.jpg and referenced as
//   /images/covers/<slug>.jpg.
// - Screenshots are saved to public/images/screenshots/<slug>-<rawgId>.jpg
//   (RAWG short_screenshots, index 0 = cover duplicate is skipped) and
//   referenced as /images/screenshots/<slug>-<rawgId>.jpg.
import "dotenv/config";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GAMES_JSON = join(ROOT, "src", "data", "games.json");
const COVERS_DIR = join(ROOT, "public", "images", "covers");
const SHOTS_DIR = join(ROOT, "public", "images", "screenshots");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const onlyArg = args.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? onlyArg.slice(7).split(",") : null;
const API_KEY = process.env.RAWG_API_KEY || "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rawgSearch(title) {
  const url = `https://api.rawg.io/api/games?key=${API_KEY}&search=${encodeURIComponent(
    title
  )}&search_precise=true&page_size=5`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`RAWG HTTP ${res.status}`);
  const data = await res.json();
  const want = title.toLowerCase();
  return (data.results || []).find((r) => (r.name || "").toLowerCase() === want) || null;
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

async function main() {
  if (!DRY_RUN && !API_KEY) {
    console.error("RAWG_API_KEY is required (get a free key at https://rawg.io/apidocs).");
    console.error("Tip: run with --dry-run first to preview changes without a key.");
    process.exit(1);
  }

  const games = JSON.parse(readFileSync(GAMES_JSON, "utf8"));
  const targets = ONLY ? games.filter((g) => ONLY.includes(g.slug)) : games;
  console.log(
    `refresh-data: ${targets.length}/${games.length} games | mode=${DRY_RUN ? "DRY-RUN" : "APPLY"}`
  );

  if (!DRY_RUN) {
    mkdirSync(COVERS_DIR, { recursive: true });
    mkdirSync(SHOTS_DIR, { recursive: true });
  }

  let applied = 0;
  let skipped = 0;
  let failed = 0;

  for (const game of targets) {
    const label = `${game.slug} (${game.titleEn})`;
    try {
      const hit = await rawgSearch(game.titleEn);
      if (!hit) {
        console.log(`SKIP  ${label}: no exact RAWG match (fictional/seed title)`);
        skipped++;
      } else {
        const changes = [];
        if (game.releaseDate !== hit.released && hit.released) {
          changes.push(`releaseDate ${game.releaseDate} -> ${hit.released}`);
          game.releaseDate = hit.released;
          game.releaseYear = Number(hit.released.slice(0, 4)) || game.releaseYear;
        }
        if (hit.rating && Math.abs(game.rawgRating - hit.rating) > 0.001) {
          changes.push(`rawgRating ${game.rawgRating} -> ${hit.rating.toFixed(2)}`);
          game.rawgRating = Number(hit.rating.toFixed(2));
        }
        const mc = hit.metacritic ?? null;
        if ((game.metacritic ?? null) !== mc && mc !== null) {
          changes.push(`metacritic ${game.metacritic} -> ${mc}`);
          game.metacritic = mc;
        }
        if (hit.background_image) {
          const coverPath = `/images/covers/${game.slug}.jpg`;
          if (DRY_RUN) {
            changes.push(`cover -> ${coverPath} (download skipped in dry-run)`);
          } else {
            const destFile = join(COVERS_DIR, `${game.slug}.jpg`);
            const bytes = await downloadCover(hit.background_image, destFile);
            game.coverImage = coverPath;
            changes.push(`cover -> ${coverPath} (${Math.round(bytes / 1024)}KB)`);
          }
        }
        // Gameplay screenshots: short_screenshots[0] mirrors the cover, keep
        // [1..4]. Skip games that already have shots (idempotent refresh).
        const shots = (hit.short_screenshots || []).slice(1, 5);
        if (shots.length > 0 && (game.screenshotsJson || []).length === 0) {
          const paths = [];
          for (const s of shots) {
            const webPath = `/images/screenshots/${game.slug}-${s.id}.jpg`;
            if (DRY_RUN) {
              paths.push(webPath);
              continue;
            }
            try {
              await downloadScreenshot(s.image, join(SHOTS_DIR, `${game.slug}-${s.id}.jpg`));
              paths.push(webPath);
              await sleep(300);
            } catch (err) {
              // Failed downloads are simply omitted — no broken images on pages.
            }
          }
          if (paths.length > 0) {
            game.screenshotsJson = paths;
            changes.push(
              DRY_RUN
                ? `screenshots -> ${paths.length} (download skipped in dry-run)`
                : `screenshots -> ${paths.length} saved`
            );
          }
        }
        if (changes.length === 0) {
          console.log(`OK    ${label}: already up to date`);
        } else {
          console.log(`OK    ${label}: ${changes.join("; ")}`);
          applied++;
        }
      }
    } catch (err) {
      console.error(`FAIL  ${label}: ${err.message}`);
      failed++;
    }
    await sleep(350); // stay friendly to RAWG rate limits
  }

  if (!DRY_RUN) {
    writeFileSync(GAMES_JSON, JSON.stringify(games, null, 2) + "\n");
    console.log(`games.json written (${games.length} rows).`);
  }
  console.log(
    `done. applied=${applied} up-to-date/skipped=${skipped} failed=${failed}${
      DRY_RUN ? " (dry-run, nothing written)" : ""
    }`
  );
  if (!DRY_RUN) {
    console.log("next: npm run build");
  }
}

main();
