// Cloud-side data completion: real prices (CheapShark, Steam appdetails fallback) + PC specs (Steam appdetails,
// PCGamingWiki fallback) for all games missing them.
// Designed to run on GitHub Actions (direct internet). Local dev may need proxy.
// Usage: node tools/backfill-prices-specs.mjs [--dry-run]
import "dotenv/config";
import { readFileSync, writeFileSync } from "node:fs";

// store search page builders (mirror of src/lib/constants.ts storeSearchUrl, keyed by CheapShark storeID)
const CS_STORE_SEARCH = {
  "1": (q) => `https://store.steampowered.com/search/?term=${q}`,
  "3": (q) => `https://www.greenmangaming.com/search?query=${q}`,
  "6": (q) => `https://www.gog.com/en/search?query=${q}`,
  "8": (q) => `https://www.nuuvem.com.br/search?q=${q}`,
  "13": (q) => `https://www.winstore.com.br/search?q=${q}`,
  "15": (q) => `https://www.epicgames.com/store/zh-CN/search?q=${q}`,
  "25": (q) => `https://www.humblebundle.com/search?query=${q}`,
  "30": (q) => `https://www.gamebillet.com/search?q=${q}`,
  "31": (q) => `https://www.gamesplanet.com/search?q=${q}`,
};
const csStoreUrl = (storeID, title) => (CS_STORE_SEARCH[storeID] || CS_STORE_SEARCH["1"])(encodeURIComponent(title));
const STORE_URL_BY_SLUG = {
  steam: (t) => `https://store.steampowered.com/search/?term=${encodeURIComponent(t)}`,
};

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { headers: { "User-Agent": "Mozilla/5.0 gamecharts/1.0" } };

const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const deals = JSON.parse(readFileSync("src/data/deals.json", "utf8"));
const specsRaw = readFileSync("src/data/game-specs.json", "utf8");
const specs = JSON.parse(specsRaw);
const USD2CNY = 7.2;

const withDeal = new Set(deals.map((d) => d.gameId));
const specTargets = new Set(
  Object.keys(specs).filter((k) => k !== "_comment")
);
const targets = games.filter((g) => !withDeal.has(g.id) || !specTargets.has(g.slug));
const limitArg = args.find((a) => a.startsWith("--limit="));
const LIMIT = limitArg ? parseInt(limitArg.split("=")[1], 10) : 0;
const runList = LIMIT > 0 ? targets.slice(0, LIMIT) : targets;
console.log(`backfill-prices-specs: ${runList.length}/${targets.length} games to complete`);

// steam appid cache lookup via store search
const steamSearch = async (term) => {
  const r = await fetch(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=us&l=english`,
    { ...UA, signal: AbortSignal.timeout(15000) }
  );
  if (!r.ok) return [];
  return (await r.json()).items || [];
};

const cheapsharkSearch = async (term) => {
  const r = await fetch(
    `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(term)}&limit=5`,
    { signal: AbortSignal.timeout(15000) }
  );
  if (!r.ok) return [];
  return await r.json();
};

const steamAppDetails = async (appId) => {
  const r = await fetch(
    `https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us&l=english`,
    { ...UA, signal: AbortSignal.timeout(15000) }
  );
  if (!r.ok) return null;
  const j = await r.json();
  return j?.[appId]?.success ? j[appId].data : null;
};

const parseSpec = (pcReqs) => {
  if (!pcReqs) return null;
  const pick = (label) => {
    const m = pcReqs.split("<br>").find((l) => l.toLowerCase().includes(label));
    return m ? m.replace(/<[^>]+>/g, "").split(":").slice(1).join(":").trim() : "";
  };
  const os = pick("os") || "Windows 10 64-bit";
  const cpu = pick("processor") || "Unknown";
  const ram = pick("memory") || "8 GB RAM";
  const gpu = pick("graphics") || "Unknown";
  const storage = pick("storage") || pick("directx") || "Unknown";
  if (cpu === "Unknown" && gpu === "Unknown") return null;
  return { os, cpu, ram, gpu, storage };
};

const STORE_NAMES = { "1": "Steam", "2": "GamersGate", "3": "GreenManGaming", "4": "Amazon", "6": "GOG", "7": "WinGameStore", "8": "Nuuvem", "9": "GameStop", "10": "Gamesplanet", "11": "Gamesload", "12": "Gameforge", "13": "Fanatical", "14": "GOG", "15": "Epic Games Store", "16": "BSD", "20": "IndieGala", "21": "Blazing", "22": "Steam", "23": "Silver", "24": "hrk", "25": "Gameseed", "26": "RGB", "27": "Eneba", "28": "Gamebillet", "29": "Epic", "30": "Gamesplanet", "31": "DLGamer", "32": "Adventure", "33": "Digitaldownload", "34": "AppStore", "35": "Joystick", "36": "Juicy", "37": "Gamivo", "38": "2game", "40": "Epic", "41": "Funstersplace" };

let addedDeals = 0, addedSpecs = 0, noData = 0, failed = 0;
let nextDealId = Math.max(0, ...deals.map((d) => d.id)) + 1;

for (const g of runList) {
  try {
    const items = await steamSearch(g.titleEn);
    await sleep(350);
    const cs = await cheapsharkSearch(g.titleEn).catch(() => []);
    await sleep(350);
    const top = items[0];
    const csHit = cs.find((h) => top && h.steamAppID === String(top.id)) || cs[0];
    // one appdetails call per game, shared by price fallback + specs
    const app = top ? await steamAppDetails(top.id) : null;
    await sleep(350);
    const dealBefore = deals.length;

    // --- price row ---
    if (!withDeal.has(g.id) && csHit) {
      const dRes = await fetch(`https://www.cheapshark.com/api/1.0/games?id=${csHit.gameID}`, { signal: AbortSignal.timeout(15000) }).catch(() => null);
      await sleep(350);
      if (dRes && dRes.ok) {
        const info = await dRes.json();
        const best = (info.deals || []).slice().sort((a, b) => a.price - b.price)[0];
        if (best) {
          const price = Math.round(parseFloat(best.price) * USD2CNY);
          const retail = Math.round(parseFloat(best.retailPrice || best.price) * USD2CNY);
          deals.push({
            id: nextDealId++,
            gameId: g.id,
            storeSlug: best.storeID === "1" ? "steam" : `store-${best.storeID}`,
            storeName: STORE_NAMES[best.storeID] || `Store ${best.storeID}`,
            currency: "CNY",
            originalPrice: retail,
            currentPrice: price,
            discountPct: Math.round(parseFloat(best.savings || 0)),
            isHistoricalLow: !!(info.cheapestPrice && parseFloat(info.cheapestPrice.price) >= parseFloat(best.price)),
            historicalLowPrice: info.cheapestPrice ? Math.round(parseFloat(info.cheapestPrice.price) * USD2CNY) : price,
            regionNote: "国际区参考价（USD 折算）",
            drm: "Steam Key",
            affiliateUrl: csHit.steamAppID && best.storeID === "1" ? `https://store.steampowered.com/app/${csHit.steamAppID}` : csStoreUrl(best.storeID, g.titleEn),
            clickCount: 0,
            expiresAt: "",
            updatedAt: new Date().toISOString(),
          });
          addedDeals++;
        }
      }
    }

    // --- specs from the shared appdetails payload ---
    if (!specTargets.has(g.slug) && app) {
      const min = parseSpec(app?.pc_requirements?.minimum || "");
      const rec = parseSpec(app?.pc_requirements?.recommended || "");
      if (min) {
        specs[g.slug] = { minimum: min, recommended: rec };
        addedSpecs++;
      }
    }

    // --- Steam price_overview fallback when CheapShark had nothing ---
    if (!withDeal.has(g.id) && deals.length === dealBefore && app?.price_overview) {
      const ov = app.price_overview;
      const price = Math.round(ov.final / 100 * USD2CNY);
      const retail = Math.round(ov.initial / 100 * USD2CNY);
      deals.push({
        id: nextDealId++,
        gameId: g.id,
        storeSlug: "steam",
        storeName: "Steam",
        currency: "CNY",
        originalPrice: Math.max(retail, price),
        currentPrice: price,
        discountPct: ov.initial > 0 ? Math.round((1 - ov.final / ov.initial) * 100) : 0,
        isHistoricalLow: false,
        historicalLowPrice: price,
        regionNote: "国际区参考价（USD 折算）",
        drm: "Steam",
        affiliateUrl: STORE_URL_BY_SLUG.steam(g.titleEn),
        clickCount: 0,
        expiresAt: "",
        updatedAt: new Date().toISOString(),
      });
      addedDeals++;
    }

    if (!withDeal.has(g.id) && !deals.some((d) => d.gameId === g.id)) noData++;
  } catch (e) {
    failed++;
    if (failed <= 5) console.log(`FAIL ${g.slug}: ${e.message}`);
  }
  if ((addedDeals + addedSpecs) % 25 === 0 && addedDeals + addedSpecs > 0)
    console.log(`progress: deals +${addedDeals}, specs +${addedSpecs}`);
}

if (!DRY) {
  writeFileSync("src/data/deals.json", JSON.stringify(deals, null, 2) + "\n");
  writeFileSync("src/data/game-specs.json", JSON.stringify({ ...specs, _comment: specsRaw.match(/"_comment":\s*"([^"]+)"/)?.[1] ?? "Steam 商店页系统需求 + CheapShark 价格（自动回填）" }, null, 2) + "\n");
}
console.log(`done: deals +${addedDeals}, specs +${addedSpecs}, noData ${noData}, failed ${failed}${DRY ? " (dry-run)" : ""}`);
