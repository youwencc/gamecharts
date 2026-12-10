// Local-only admin server for gamecharts data management.
// Usage: node tools/admin.mjs [port]   (default 4301)  |  npm run admin
// Binds 127.0.0.1 ONLY — never expose beyond localhost.
// Features:
//   - Edit games (summary/verdict/pros/cons/cover/score/flags)
//   - Edit deals (price/discount/historical-low/affiliateUrl/expiry)
//   - Reorder chart rankings (writes rank/previousRank/rankDelta/history)
//   - Bulk-append affiliate tracking params per store (reserved API)
//   - Trigger `npm run build` to validate data and regenerate out/
// Every write snapshots the original file into tmp/admin-backups (keep 30).
import http from "node:http";
import { execFile } from "node:child_process";
import {
  readFileSync, writeFileSync, renameSync, mkdirSync,
  copyFileSync, readdirSync, unlinkSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const DATA_DIR = join(ROOT, "src", "data");
const BACKUP_DIR = join(ROOT, "tmp", "admin-backups");
const UI_FILE = join(HERE, "admin-ui.html");
const CONFIG_FILE = join(HERE, "affiliate-config.json");
const PORT = Number(process.argv[2] || process.env.ADMIN_PORT || 4301);

const FILES = {
  games: "games.json",
  deals: "deals.json",
  charts: "charts.json",
  chartEntries: "chart_entries.json",
};

const EDITABLE = {
  games: [
    "titleZh", "titleEn", "coverImage", "coverPosition", "releaseDate",
    "developer", "publisher", "summaryZh", "editorialVerdict",
    "prosJson", "consJson", "isNewRelease", "isUpcoming",
    "rawgRating", "metacritic", "steamPositivePct",
  ],
  deals: [
    "storeName", "currency", "originalPrice", "currentPrice", "discountPct",
    "isHistoricalLow", "historicalLowPrice", "regionNote", "drm",
    "affiliateUrl", "expiresAt",
  ],
  chartEntries: ["compositeScore", "rankNoteZh"],
};

const readData = (name) =>
  JSON.parse(readFileSync(join(DATA_DIR, FILES[name]), "utf8"));

function backupData(name) {
  mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const base = FILES[name];
  copyFileSync(join(DATA_DIR, base), join(BACKUP_DIR, `${stamp}-${base}`));
  const olds = readdirSync(BACKUP_DIR).filter((f) => f.endsWith(`-${base}`)).sort();
  while (olds.length > 30) unlinkSync(join(BACKUP_DIR, olds.shift()));
}

function writeData(name, rows) {
  backupData(name);
  const target = join(DATA_DIR, FILES[name]);
  const tmp = `${target}.tmp`;
  writeFileSync(tmp, JSON.stringify(rows, null, 2) + "\n");
  renameSync(tmp, target);
}

function readAffiliateConfig() {
  try {
    return JSON.parse(readFileSync(CONFIG_FILE, "utf8"));
  } catch {
    return { appends: {} };
  }
}

function writeAffiliateConfig(cfg) {
  const tmp = `${CONFIG_FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(cfg, null, 2) + "\n");
  renameSync(tmp, CONFIG_FILE);
}

const json = (res, code, body) => {
  const buf = Buffer.from(JSON.stringify(body));
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": buf.length,
    "Cache-Control": "no-store",
  });
  res.end(buf);
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > 2e6) { reject(new Error("request body too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch { reject(new Error("invalid JSON body")); }
    });
    req.on("error", reject);
  });
}

function pickFields(name, body) {
  const out = {};
  for (const key of EDITABLE[name] || []) if (key in body) out[key] = body[key];
  return out;
}

const todayStamp = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}-${dd}`;
};

async function handle(req, res) {
  const url = new URL(req.url, "http://127.0.0.1");
  const pathname = url.pathname;
  let m;

  if (req.method === "GET" && pathname === "/") {
    const html = readFileSync(UI_FILE);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Length": html.length });
    return res.end(html);
  }

  if (req.method === "GET" && pathname === "/api/data") {
    const games = readData("games").map((g) => ({
      id: g.id, slug: g.slug, titleZh: g.titleZh, titleEn: g.titleEn,
      coverImage: g.coverImage, metacritic: g.metacritic, rawgRating: g.rawgRating,
      isNewRelease: !!g.isNewRelease, isUpcoming: !!g.isUpcoming,
    }));
    const charts = readData("charts").map((c) => ({ id: c.id, slug: c.slug, titleZh: c.titleZh }));
    return json(res, 200, {
      games,
      charts,
      deals: readData("deals"),
      chartEntries: readData("chartEntries"),
      affiliateConfig: readAffiliateConfig(),
    });
  }

  if (req.method === "GET" && (m = pathname.match(/^\/api\/game\/(\d+)$/))) {
    const game = readData("games").find((g) => g.id === Number(m[1]));
    if (!game) return json(res, 404, { error: "game not found" });
    return json(res, 200, game);
  }

  if (req.method === "POST" && (m = pathname.match(/^\/api\/game\/(\d+)$/))) {
    const body = await readBody(req);
    const rows = readData("games");
    const row = rows.find((g) => g.id === Number(m[1]));
    if (!row) return json(res, 404, { error: "game not found" });
    Object.assign(row, pickFields("games", body));
    writeData("games", rows);
    return json(res, 200, { ok: true, id: row.id });
  }

  if (req.method === "POST" && (m = pathname.match(/^\/api\/deal\/(\d+)$/))) {
    const body = await readBody(req);
    const rows = readData("deals");
    const row = rows.find((d) => d.id === Number(m[1]));
    if (!row) return json(res, 404, { error: "deal not found" });
    Object.assign(row, pickFields("deals", body));
    row.updatedAt = new Date().toISOString();
    writeData("deals", rows);
    return json(res, 200, { ok: true, id: row.id });
  }

  if (req.method === "POST" && (m = pathname.match(/^\/api\/entry\/(\d+)$/))) {
    const body = await readBody(req);
    const rows = readData("chartEntries");
    const row = rows.find((e) => e.id === Number(m[1]));
    if (!row) return json(res, 404, { error: "chart entry not found" });
    Object.assign(row, pickFields("chartEntries", body));
    writeData("chartEntries", rows);
    return json(res, 200, { ok: true, id: row.id });
  }

  if (req.method === "POST" && (m = pathname.match(/^\/api\/chart\/(\d+)\/reorder$/))) {
    const body = await readBody(req);
    const chartId = Number(m[1]);
    const ids = Array.isArray(body.entryIds) ? body.entryIds.map(Number) : null;
    if (!ids) return json(res, 400, { error: "entryIds[] required" });
    const rows = readData("chartEntries");
    const entries = rows.filter((e) => e.chartId === chartId);
    if (!entries.length) return json(res, 404, { error: "chart not found" });
    if (entries.length !== ids.length || new Set(ids).size !== ids.length)
      return json(res, 400, { error: "entryIds must match the chart entries exactly" });
    const byId = new Map(entries.map((e) => [e.id, e]));
    const stamp = todayStamp();
    ids.forEach((id, idx) => {
      const entry = byId.get(id);
      const oldRank = entry.rank;
      entry.previousRank = oldRank;
      entry.rank = idx + 1;
      entry.rankDelta = oldRank - (idx + 1);
      const hist = Array.isArray(entry.rankHistoryJson) ? [...entry.rankHistoryJson] : [];
      const last = hist[hist.length - 1];
      if (!last || last.date !== stamp || last.rank !== entry.rank) {
        hist.push({ date: stamp, rank: entry.rank });
      }
      entry.rankHistoryJson = hist.slice(-8);
    });
    writeData("chartEntries", rows);
    return json(res, 200, { ok: true, chartId, count: ids.length });
  }

  if (req.method === "GET" && pathname === "/api/affiliate/config") {
    return json(res, 200, readAffiliateConfig());
  }

  // Reserved affiliate interface: bulk-append tracking params to one store's
  // deal links, and remember the template in tools/affiliate-config.json.
  if (req.method === "POST" && pathname === "/api/affiliate/apply") {
    const body = await readBody(req);
    const storeSlug = String(body.storeSlug || "");
    const append = String(body.append || "").trim().replace(/^[?&]+/, "");
    if (!storeSlug || !append) return json(res, 400, { error: "storeSlug and append are required" });
    const rows = readData("deals");
    let updated = 0;
    for (const deal of rows) {
      if (deal.storeSlug !== storeSlug || !deal.affiliateUrl) continue;
      if (deal.affiliateUrl.includes(append)) continue;
      deal.affiliateUrl += (deal.affiliateUrl.includes("?") ? "&" : "?") + append;
      deal.updatedAt = new Date().toISOString();
      updated += 1;
    }
    if (updated) writeData("deals", rows);
    const cfg = readAffiliateConfig();
    cfg.appends = { ...(cfg.appends || {}), [storeSlug]: append };
    writeAffiliateConfig(cfg);
    return json(res, 200, { ok: true, storeSlug, append, updated });
  }

  if (req.method === "POST" && pathname === "/api/rebuild") {
    execFile("npm", ["run", "build"], { cwd: ROOT, windowsHide: true, timeout: 300000, maxBuffer: 8e6 },
      (err, stdout, stderr) => {
        const tail = (String(stdout) + "\n" + String(stderr)).trim().split("\n").slice(-15).join("\n");
        json(res, err ? 500 : 200, { ok: !err, log: tail || "build finished" });
      });
    return;
  }

  return json(res, 404, { error: "not found" });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    try { json(res, 500, { error: String(e.message || e) }); } catch { /* already sent */ }
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`gamecharts admin ready: http://127.0.0.1:${PORT} (local only)`);
  console.log(`data dir: ${DATA_DIR}`);
  console.log(`backups : ${BACKUP_DIR}`);
});
