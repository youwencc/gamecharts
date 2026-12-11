// Backfill covers from Steam store (no API key, CN-direct) for placeholder games.
// Strategy: storesearch -> appdetails -> library_600x900.jpg (vertical) fallback header.jpg.
// Usage: node tools/backfill-covers.mjs [--dry-run] [--only=slug1,slug2]
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const onlyArg = args.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? onlyArg.slice(7).split(",") : null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", Accept: "application/json" }, signal: AbortSignal.timeout(15000) };

const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const counts = {};
for (const g of games) counts[g.coverImage] = (counts[g.coverImage] || 0) + 1;
const placeholderSet = new Set(Object.keys(counts).filter((p) => counts[p] > 1));

// Fictional site-original titles: no real cover exists anywhere; keep generated art.
const FICTIONAL = new Set([
  "stellar-horizon-rebirth", "iron-vanguard-protocol", "starlight-meadows",
  "apex-drift-touge", "zelda-tears-kingdom-switch2", "aether-rift-survivors",
  "verdant-rails-tycoon", "grand-prix-apex-2026", "soulcalibur-1998",
  "chronicles-of-ash-blade", "wild-frontier-wyverns", "neon-syndicate-zero",
  "valkyrie-tactics-crown",
]);

const isSmall = (c) => {
  try { return statSync(join("public", c)).size < 45 * 1024; } catch { return true; }
};

const targets = games.filter((g) => {
  if (ONLY && !ONLY.includes(g.slug)) return false;
  if (FICTIONAL.has(g.slug)) return false;
  if (placeholderSet.has(g.coverImage)) return true;
  if (g.coverImage.startsWith("/images/covers/") && isSmall(g.coverImage)) return true;
  return false;
});
console.log(`backfill targets: ${targets.length} games${DRY ? " (DRY RUN)" : ""}`);

let ok = 0, fail = 0;
for (const g of targets) {
  try {
    // 1) find appid by title
    const sRes = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(g.titleEn)}&cc=us&l=en`, UA);
    if (!sRes.ok) throw new Error(`storesearch HTTP ${sRes.status}`);
    const sData = await sRes.json();
    const hit = (sData.items || []).find((it) => it.type === 1) || (sData.items || [])[0];
    if (!hit) throw new Error("no steam match");
    await sleep(400);

    // 2) try vertical library cover first, then horizontal header
    let saved = null;
    for (const tpl of ["library_600x900", "header"]) {
      const imgUrl = `https://cdn.cloudflare.steamstatic.com/steam/apps/${hit.id}/${tpl === "header" ? "header" : tpl}.jpg`;
      const imgRes = await fetch(imgUrl, { headers: UA.headers, signal: AbortSignal.timeout(15000) });
      if (imgRes.ok) {
        const buf = Buffer.from(await imgRes.arrayBuffer());
        if (buf.length > 5000) {
          if (!DRY) {
            mkdirSync("public/images/covers", { recursive: true });
            writeFileSync(join("public/images/covers", `${g.slug}.jpg`), buf);
            g.coverImage = `/images/covers/${g.slug}.jpg`;
          }
          saved = `${tpl} (${hit.id}, ${(buf.length / 1024).toFixed(0)}KB)`;
          break;
        }
      }
      await sleep(300);
    }
    if (!saved) throw new Error("no usable steam image");
    console.log(`OK    ${g.slug}: ${saved}`);
    ok++;
  } catch (e) {
    console.log(`FAIL  ${g.slug}: ${e.message}`);
    fail++;
  }
  await sleep(500);
}

if (!DRY && ok > 0) {
  writeFileSync("src/data/games.json", JSON.stringify(games, null, 2) + "\n");
  console.log("games.json updated");
}
console.log(`done: ${ok} ok, ${fail} fail`);
