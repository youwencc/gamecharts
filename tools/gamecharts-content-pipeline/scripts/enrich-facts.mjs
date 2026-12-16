// Collect Steam store FACTS per game (appid, names, features, languages,
// achievements). Raw detailed_description is saved for reference only — site
// copy is generated separately (anti-duplication design).
// Usage: node scripts/enrich-facts.mjs [--limit=N] [--games=path] [--state=path] [--rawdir=path]
// Requires curl reachable via proxy (edit PROXY below if your setup differs).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Resolve repo root from this script location (tools/<id>/scripts/ -> repo root x3)
const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..", "..", "..");

const PROXY = ["-x", "socks5h://127.0.0.1:10808", "--ssl-no-revoke"];
const UA = ["-A", "Mozilla/5.0 gamecharts-pipeline"];

const arg = (name, def) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? a.split("=").slice(1).join("=") : def;
};
const LIMIT = parseInt(arg("limit", "0"), 10);
const GAMES = arg("games", path.join(ROOT, "src/data/games.json"));
const STATE = arg("state", path.join(ROOT, "tmp/enrich-state.json"));
const RAWDIR = arg("rawdir", path.join(ROOT, "ai_temp/steam-detail"));
fs.mkdirSync(RAWDIR, { recursive: true });

const games = JSON.parse(fs.readFileSync(GAMES, "utf8"));
let state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : {};

const curlJson = (url) => {
  const r = spawnSync("curl", [...PROXY, ...UA, "--max-time", "25", "-sS", url], {
    encoding: "buffer",
    maxBuffer: 10 * 1024 * 1024,
  });
  if (r.status !== 0 || !r.stdout || !r.stdout.length) return null;
  try {
    return JSON.parse(r.stdout.toString("utf8"));
  } catch {
    return null;
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function searchAppid(title) {
  const j = curlJson(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(title)}&cc=us&l=english`
  );
  const items = j && j.items ? j.items : [];
  if (!items.length) return 0;
  const t = norm(title);
  const exact = items.find((x) => norm(x.name) === t);
  if (exact) return exact.id;
  const head = t.slice(0, Math.max(8, Math.floor(t.length * 0.6)));
  const partial = items.find((x) => norm(x.name).includes(head));
  return partial ? partial.id : 0;
}

function fetchDetails(appid) {
  for (const lang of ["schinese", "english"]) {
    const j = curlJson(
      `https://store.steampowered.com/api/appdetails?appids=${appid}&cc=us&l=${lang}`
    );
    const d = j && j[appid] && j[appid].success ? j[appid].data : null;
    if (d) return d;
  }
  return null;
}

function extract(d) {
  const cats = (d.categories || []).map((c) => c.description);
  const langs = d.supported_languages || "";
  return {
    appid: d.steam_appid,
    steamName: d.name,
    short: (d.short_description || "").slice(0, 400),
    detailedLen: (d.detailed_description || "").length,
    features: cats.slice(0, 12),
    hasSimplifiedChinese: /简体/.test(langs),
    achievements: d.achievements && d.achievements.total ? d.achievements.total : 0,
    dlcCount: (d.dlc || []).length,
    releaseText: d.release_date && d.release_date.date ? d.release_date.date : "",
    genresSteam: (d.genres || []).map((g) => g.description).slice(0, 8),
    requiredAge: d.required_age || 0,
    at: new Date().toISOString().slice(0, 10),
  };
}

(async () => {
  const todo = games.filter(
    (g) => !state[g.slug] || (!state[g.slug].noSteam && !state[g.slug].appid)
  );
  const run = LIMIT > 0 ? todo.slice(0, LIMIT) : todo;
  console.log(`todo ${todo.length}/${games.length}, running ${run.length}${LIMIT ? " (dry-run)" : ""}`);
  let ok = 0, noSteam = 0, fail = 0;
  for (const g of run) {
    try {
      const appid = searchAppid(g.titleEn);
      if (!appid) {
        state[g.slug] = { noSteam: true, at: new Date().toISOString().slice(0, 10) };
        noSteam++;
      } else {
        const d = fetchDetails(appid);
        if (!d) throw new Error("appdetails empty");
        fs.writeFileSync(path.join(RAWDIR, `${g.slug}.html`), d.detailed_description || "");
        state[g.slug] = extract(d);
        ok++;
      }
    } catch (e) {
      fail++;
      if (fail <= 5) console.log(`FAIL ${g.slug}: ${e.message}`);
    }
    fs.writeFileSync(STATE, JSON.stringify(state));
    const done = ok + noSteam + fail;
    if (done % 25 === 0) console.log(`progress ${done}/${run.length} ok=${ok} noSteam=${noSteam} fail=${fail}`);
    await sleep(1200);
  }
  console.log(`done. ok=${ok} noSteam=${noSteam} fail=${fail} stateTotal=${Object.keys(state).length}`);
  if (LIMIT > 0) {
    const sample = run.map((g) => state[g.slug]).filter((s) => s && s.appid)[0];
    if (sample) console.log("SAMPLE:", JSON.stringify(sample).slice(0, 400));
  }
})();
