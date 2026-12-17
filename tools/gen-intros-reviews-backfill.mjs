// Backfill REAL Steam community reviews for intro rows without reviews.
// Reads src/data/game-intros.json, targets rows lacking reviews, resolves the
// Steam appid via the storesearch API (state file was lost), fetches the
// community reviews page and writes ONLY the reviews field back — paragraphs,
// facts and everything already published stay untouched.
// Usage:
//   node tools/gen-intros-reviews-backfill.mjs              # full run
//   node tools/gen-intros-reviews-backfill.mjs --slug=x     # single game
//   node tools/gen-intros-reviews-backfill.mjs --dry-run
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd().replace(/tools$/, "");
const OUT = `${ROOT}/src/data/game-intros.json`;
const SLEEP_MS = 2800;

const argv = process.argv.slice(2);
const DRY = argv.includes("--dry-run");
const slugArg = (argv.find((a) => a.startsWith("--slug=")) || "").slice(7);

const intros = JSON.parse(readFileSync(OUT, "utf8"));
const games = JSON.parse(readFileSync(`${ROOT}/src/data/games.json`, "utf8"));
const gameBySlug = new Map(games.map((g) => [g.slug, g]));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sleepSync = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };

const CURL = ["-x", "socks5h://127.0.0.1:10808", "--ssl-no-revoke", "--compressed", "-sS", "-L",
  "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"];
const getHtml = (url) => {
  for (let i = 0; i < 3; i++) {
    try {
      const out = execFileSync("curl", [...CURL, "--max-time", i === 0 ? "30" : "45", "-w", "\n@@FINAL@@%{url_effective}", url], { encoding: "utf8", maxBuffer: 1 << 25 });
      const sep = out.lastIndexOf("@@FINAL@@");
      const html = out.slice(0, sep);
      const finalUrl = out.slice(sep + 9).trim();
      if (html && html.length > 5000) return { html, finalUrl };
    } catch {}
    sleepSync(6000);
  }
  return { html: "", finalUrl: "" };
};
const strip = (s) =>
  s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
const zhLen = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;

// ---- reviews extraction (same rules as gen-intros-v2) ----
function extractReviews(html, want = 3) {
  const cards = html.split('<div class="apphub_UserReviewCardContent">').slice(1);
  const reviews = [];
  for (const raw of cards) {
    const textM = /<div class="apphub_CardTextContent">([\s\S]*?)<\/div>\s*<\/div>/.exec(raw);
    if (!textM) continue;
    const body = strip(textM[1].replace(/<div class="date_posted">[\s\S]*?<\/div>/, ""));
    if (body.length < 40 || body.length > 600) continue;
    const slashDensity = (body.match(/\//g) || []).length / Math.max(body.length, 1);
    const banned = /学习版|盗版|破解|3dm|游侠|steamfactory|鉴赏家培养|求关注|QJ|nmsl|sb\b|傻逼|他妈|卧槽|我操| Wright|转发抽奖/i;
    const zhRatio = zhLen(body) / Math.max(body.length, 1);
    if (banned.test(body) || slashDensity > 0.06 || zhRatio < 0.35) continue;
    const recM = /title="(特别好评|多半好评|褒贬不一|差评|大多为差评)"/.exec(raw);
    const recommended = recM ? /好评/.test(recM[1]) : !/不推荐/.test(raw.slice(0, 2500));
    const head = raw.slice(0, raw.indexOf('<div class="apphub_CardTextContent">'));
    const hoursM = /([\d,]+(?:\.\d+)?)\s*小时/.exec(strip(head));
    const helpfulM = /有 ([\d,]+) 人觉得这篇评测有价值/.exec(raw);
    const authorM = /steamcommunity\.com\/(?:profiles|id)\/[^"]+"[^>]*>([^<]{1,40})<\/a>/.exec(raw);
    reviews.push({
      author: authorM ? authorM[1].trim() : "Steam 玩家",
      hours: hoursM ? Number(hoursM[1].replace(/,/g, "")) : null,
      helpful: helpfulM ? Number(helpfulM[1].replace(/,/g, "")) : 0,
      text: body,
      recommended,
    });
  }
  const seen = new Set();
  return reviews.filter((r) => {
    const k = r.text.slice(0, 20);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).sort((a, b) => b.helpful - a.helpful).slice(0, want);
}

// ---- appid resolution via storesearch (persisted so reruns skip re-query) ----
const CACHE_PATH = `${ROOT}/ai_temp/appid-cache.json`;
let appidCache = new Map();
try { appidCache = new Map(Object.entries(JSON.parse(readFileSync(CACHE_PATH, "utf8")))); } catch {}
const DLC_NOISE = /dlc|deluxe|upgrade|bundle|soundtrack|ost|pre-order|season pass|demo|beta|test|edition(?! )*$/i;
function resolveAppid(g) {
  if (appidCache.has(g.slug)) return appidCache.get(g.slug);
  let appid = 0;
  try {
    const term = g.titleEn.replace(/[（(].*$/, "").trim();
    const r = execFileSync("curl", [...CURL, "--max-time", "25", `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=us&l=en`], { encoding: "utf8" });
    const items = JSON.parse(r).items || [];
    const toks = term.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    const hit = items.find((x) => {
      if (DLC_NOISE.test(x.name)) return false;
      const n = x.name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
      const overlap = toks.filter((t) => n.includes(t)).length;
      return toks.length > 0 && overlap / toks.length >= 0.6;
    });
    if (hit) appid = hit.id;
  } catch {}
  appidCache.set(g.slug, appid);
  try { writeFileSync(CACHE_PATH, JSON.stringify(Object.fromEntries(appidCache), null, 1), "utf8"); } catch {}
  return appid;
}

// ---- main ----
const targets = (slugArg ? [slugArg] : Object.keys(intros)).filter((s) => {
  const row = intros[s];
  return row && (!row.reviews || row.reviews.length === 0) && gameBySlug.has(s);
});
console.log(`targets without reviews: ${targets.length}${slugArg ? ` (slug=${slugArg})` : ""}`);

let done = 0, got = 0, noApp = 0, empty = 0, failed = 0;
const deferred = [];
for (const slug of targets) {
  const g = gameBySlug.get(slug);
  const appid = resolveAppid(g);
  if (!appid) { noApp++; console.log(`NOAPP ${slug} (${g.titleEn})`); await sleep(SLEEP_MS); continue; }
  let { html, finalUrl } = getHtml(`https://steamcommunity.com/app/${appid}/reviews/?l=schinese&browsefilter=mostuseful&filter=off`);
  const realId = /\/app\/(\d+)/.exec(finalUrl)?.[1];
  if (html && realId && realId !== String(appid)) {
    await sleep(SLEEP_MS);
    html = getHtml(`https://steamcommunity.com/app/${realId}/reviews/?l=schinese&browsefilter=mostuseful&filter=off`).html;
  }
  if (!html) { failed++; console.log(`FAIL ${slug}: fetch error`); await sleep(SLEEP_MS); continue; }
  if ((html.match(/apphub_UserReviewCardContent/g) || []).length === 0) {
    deferred.push(slug); console.log(`DEFER ${slug}: soft-blocked shell`); await sleep(SLEEP_MS * 4); continue;
  }
  const reviews = extractReviews(html, 3);
  if (reviews.length === 0) { empty++; console.log(`EMPTY ${slug}: no review passed quality gate`); await sleep(SLEEP_MS); continue; }
  if (!DRY) {
    intros[slug].reviews = reviews;
    intros[slug].updatedAt = new Date().toISOString();
  }
  got++; done++;
  console.log(`OK ${slug}: +${reviews.length} reviews`);
  if (done % 25 === 0) { writeFileSync(OUT, JSON.stringify(intros, null, 1), "utf8"); console.log(`progress: ${done} written`); }
  await sleep(SLEEP_MS);
}
if (!DRY) writeFileSync(OUT, JSON.stringify(intros, null, 1), "utf8");
console.log(`done: got=${got}, empty=${empty}, noApp=${noApp}, failed=${failed}, deferred=${deferred.length}${DRY ? " (dry-run)" : ""}`);
if (deferred.length) writeFileSync(`${ROOT}/ai_temp/backfill-deferred.json`, JSON.stringify(deferred, null, 1), "utf8");
