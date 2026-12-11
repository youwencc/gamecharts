// Backfill real prices from CheapShark API (free, no key) into deals.json.
// Only Steam-listed games get rows; fictional titles naturally miss out.
// Usage: node tools/backfill-prices.mjs [--only=slug1,slug2] [--dry-run]
import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";

const GAMES = "src/data/games.json";
const DEALS = "src/data/deals.json";
const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const onlyArg = args.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? onlyArg.slice(7).split(",") : null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const games = JSON.parse(readFileSync(GAMES, "utf8"));
const deals = JSON.parse(readFileSync(DEALS, "utf8"));
const existing = new Set(deals.map((d) => d.gameId));
const targets = (ONLY ? games.filter((g) => ONLY.includes(g.slug)) : games).filter(
  (g) => !existing.has(g.id)
);
console.log(`backfill-prices: ${targets.length} games without deals | mode=${DRY ? "DRY" : "APPLY"}`);

const STEAM_APP_RE = /\/app\/(\d+)/;
let added = 0, noData = 0, failed = 0;
let nextId = Math.max(0, ...deals.map((d) => d.id)) + 1;

for (const g of targets) {
  try {
    // 1) find CheapShark game id by title
    const sUrl = `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(g.titleEn)}&limit=3`;
    const sRes = await fetch(sUrl, { signal: AbortSignal.timeout(15000) });
    if (!sRes.ok) throw new Error(`HTTP ${sRes.status}`);
    const hits = await sRes.json();
    if (!hits.length) { noData++; continue; }
    // verify with Steam store search to cross-check the appid belongs to this title
    await sleep(350);
    const stUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(g.titleEn)}&cc=cn&l=english`;
    const stRes = await fetch(stUrl, { signal: AbortSignal.timeout(15000) });
    const stItems = stRes.ok ? (await stRes.json()).items || [] : [];
    const steamId = stItems[0]?.id;

    // pick CheapShark hit; prefer one whose steamAppId matches Steam search top
    const pick =
      hits.find((h) => steamId && h.steamAppID === String(steamId)) ||
      (hits[0].steamAppID ? hits[0] : null);
    if (!pick) { noData++; continue; }

    // 2) get cheapest deal info (CNY approximated from USD x7.2 at render? keep USD? -> store in CNY-like scale of the store page)
    await sleep(350);
    const dUrl = `https://www.cheapshark.com/api/1.0/games?id=${pick.gameID}`;
    const dRes = await fetch(dUrl, { signal: AbortSignal.timeout(15000) });
    if (!dRes.ok) throw new Error(`detail HTTP ${dRes.status}`);
    const info = await dRes.json();
    const best = (info.deals || []).sort((a, b) => parseFloat(a.price) - parseFloat(b.price))[0];
    if (!best) { noData++; continue; }

    const price = Math.round(parseFloat(best.price) * 7.2); // USD->CNY approximation
    const retail = Math.round(parseFloat(best.retailPrice || info.cheapestPriceClassic?.price || best.price) * 7.2);
    const pct = best.savings ? Math.round(parseFloat(best.savings)) : Math.round((1 - best.price / (best.retailPrice || best.price)) * 100);
    const row = {
      id: nextId++,
      gameId: g.id,
      storeSlug: best.storeID === "1" ? "steam" : `store-${best.storeID}`,
      storeName: best.storeID === "1" ? "Steam" : `Store #${best.storeID}`,
      currency: "CNY",
      originalPrice: retail,
      currentPrice: price,
      discountPct: pct,
      isHistoricalLow: info.cheapestPrice && parseFloat(info.cheapestPrice.price) >= parseFloat(best.price),
      historicalLowPrice: info.cheapestPrice ? Math.round(parseFloat(info.cheapestPrice.price) * 7.2) : price,
      regionNote: "国区参考价（USD 折算）",
      drm: "Steam Key",
      affiliateUrl: pick.steamAppID ? `https://store.steampowered.com/app/${pick.steamAppID}` : "",
      clickCount: 0,
      expiresAt: "",
      updatedAt: new Date().toISOString(),
    };
    if (!DRY) deals.push(row);
    added++;
    if (added <= 12 || added % 40 === 0) console.log(`OK ${g.slug}: CNY ${price} (was retail ${retail})`);
  } catch (e) {
    failed++;
    if (failed <= 5) console.log(`FAIL ${g.slug}: ${e.message}`);
  }
  await sleep(400);
}
if (!DRY && added > 0) writeFileSync(DEALS, JSON.stringify(deals, null, 2) + "\n");
console.log(`done: added=${added} noData=${noData} failed=${failed}${DRY ? " (dry-run)" : ""}`);
