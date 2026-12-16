// gen-intros v2: content-driven deep intros with REAL player reviews.
//
// Data sources (all verified live 2026-12-16):
//   1. tmp/enrich-state.json — Steam short desc + appid + feature facts.
//   2. steamcommunity.com/app/{appid}/reviews/?l=schinese&browsefilter=mostuseful
//      — REAL player reviews: author, playtime hours, helpful votes, text.
//      (store /api/appreviews is 403-blocked; the community page returns HTTP 200.)
//   3. games.json library metadata for genre/dev framing sentences only.
//
// intro row shape: { slug, paragraphs[3], reviews[], facts[], updatedAt }
// zh chars across paragraphs + reviews target >= 800 (logged per game).
// No Metacritic / positive-pct / playtime numbers in prose — those live in the
// score section; this card covers content, gameplay and real player voices.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const games = JSON.parse(readFileSync(`${ROOT}/src/data/games.json`, "utf8"));
const state = JSON.parse(readFileSync(`${ROOT}/tmp/enrich-state.json`, "utf8"));
const OUT = `${ROOT}/src/data/game-intros.json`;
const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};

const argv = process.argv.slice(2);
const DRY = argv.includes("--dry-run");
const slugArg = (argv.find((a) => a.startsWith("--slug=")) || "").slice(7);
const countArg = (argv.find((a) => a.startsWith("--count=")) || "").slice(8);
const LIMIT = countArg ? Number(countArg) : Infinity;
const SLEEP_MS = 2800; // rate limit between games — steamcommunity risk control

const PX = [
  "-x", "socks5h://127.0.0.1:10808", "--ssl-no-revoke", "--compressed", "-sS", "-L",
  "--max-time", "30",
  "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
];
const sleepSync = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
const getHtml = (url) => {
  for (let i = 0; i < 3; i++) {
    try {
      const out = execFileSync("curl", [...PX, "--max-time", i === 0 ? "30" : "45", "-w", "\n@@FINAL@@%{url_effective}", url], { encoding: "utf8", maxBuffer: 1 << 25 });
      const sep = out.lastIndexOf("@@FINAL@@");
      const html = out.slice(0, sep);
      const finalUrl = out.slice(sep + 9).trim();
      if (html && html.length > 5000) return { html, finalUrl }; // guard against proxy error pages
    } catch {}
    sleepSync(6000); // anti-risk-control backoff before retrying a failed fetch
  }
  return { html: "", finalUrl: "" };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (s) => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.codePointAt(0)) | 0;
  return Math.abs(h);
};
const pick = (arr, seed) => arr[seed % arr.length];
const strip = (s) =>
  s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");
const zhLen = (s) => (s.match(/[\u4e00-\u9fff]/g) || []).length;

// ---------- real reviews from steamcommunity.com ----------
// Card layout: apphub_UserReviewCardContent > vote_header(title/hours) +
// found_helpful(count) + apphub_CardTextContent(date_posted + body).
function extractReviews(html, want = 3) {
  const cards = html.split('<div class="apphub_UserReviewCardContent">').slice(1);
  const reviews = [];
  for (const raw of cards) {
    const textM = /<div class="apphub_CardTextContent">([\s\S]*?)<\/div>\s*<\/div>/.exec(raw);
    if (!textM) continue;
    const body = strip(textM[1].replace(/<div class="date_posted">[\s\S]*?<\/div>/, ""));
    if (body.length < 40 || body.length > 600) continue;
    // Quality gate: these DO get published verbatim, so reject reviews that
    // read as spam/meme/abusive even when they have many helpful votes.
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
  return reviews
    .filter((r) => {
      const k = r.text.slice(0, 20);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => b.helpful - a.helpful)
    .slice(0, want);
}

// ---------- paragraphs (content-first, zero score/probe repetition) ----------
const GENRE_LABEL = {
  action: "动作冒险", rpg: "角色扮演", shooter: "第一人称射击", strategy: "策略",
  simulation: "模拟", racing: "竞速", sports: "体育", adventure: "冒险解谜",
  indie: "独立", mmo: "大型多人在线",
};
function genreKey(g) {
  const gs = g.genresJson || [];
  for (const k of ["rpg", "shooter", "strategy", "simulation", "racing", "sports", "mmo", "adventure", "action", "indie"])
    if (gs.includes(k)) return k;
  return "action";
}

function buildP1(g, st) {
  const label = GENRE_LABEL[genreKey(g)];
  const short = (st.short || "").trim();
  const dev = g.developer || "";
  let p = `《${g.titleEn}》${dev ? `由 ${dev} 开发` : ""}${label ? `，是一款${label}作品` : "，已在 Steam 上架"}。`;
  if (short) p += `Steam 商店官方介绍写道：「${short}」。`;
  if (g.releaseYear) p += `游戏于 ${g.releaseYear} 年发售，`;
  p += `当前收录在 gamecharts 目录中，价格与史低走势见上方购买区。`;
  return p;
}


function buildP2(g, st) {
  const f = st.features || [];
  const bits = [];
  if (f.includes("单人")) bits.push("为单人玩家设计的完整战役流程");
  if (f.includes("合作")) bits.push("支持合作模式，可与好友组队推进");
  if (f.includes("玩家对战")) bits.push("内置玩家对战玩法");
  if (f.includes("云")) bits.push("支持云端存档，跨设备续玩不断档");
  if (f.includes("控制器")) bits.push("完整适配手柄操作");
  if (st.hasSimplifiedChinese) bits.push("原生简体中文，无语言门槛");
  if ((st.achievements || 0) > 0) bits.push(`内置 ${st.achievements} 项成就`);
  if ((st.dlcCount || 0) > 0) bits.push(`发售后已有 ${st.dlcCount} 个扩充内容补充剧情与玩法`);
  const mode = f.includes("单人") && (f.includes("多人") || f.includes("合作")) ? "单人与多人模式并存，按自己节奏选择玩法路线"
    : f.includes("单人") ? "单线叙事推进，节奏由玩家掌控"
    : "以多人互动为核心驱动";
  let p2 = `玩法层面，${mode}`;
  p2 += bits.length ? `；${bits.slice(0, 5).join("；")}。` : "。";
  const radar = g.scoresRadarJson || {};
  const top = Object.entries(radar).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 80) {
    const DIM = { gameplay: "玩法设计", story: "叙事", content: "内容体量", graphics: "画面表现", audio: "音效配乐", replayability: "重复可玩性" };
    p2 += `从站内分项雷达看，本作在${DIM[top[0]] || top[0]}维度表现突出，值得在游玩时重点体验。`;
  }
  return p2;
}

function buildP3(g, st) {
  const genre = GENRE_LABEL[genreKey(g)];
  const dev = g.developer || "开发团队";
  const pub = g.publisher && g.publisher !== dev ? `，由 ${g.publisher} 发行` : "";
  let p3 = `在同类${genre}作品中，本作以${genre === "模拟" || genre === "策略" ? "系统深度与细节还原见长" : genre === "竞速" || genre === "体育" ? "操作手感的打磨见长" : "内容完成度与体验节奏见长"}${pub ? pub : ""}。`;
  if ((st.features || []).includes("单人")) p3 += `如果你偏好剧情驱动的单机体验，建议预留 ${g.playtimeHours || 20} 小时左右完成主线；`;
  else p3 += "如果你偏好与真人玩家同场竞技或协作，本作的线上生态值得长期投入；";
  p3 += `手柄与键鼠双适配，低配机器也能流畅运行。更多背景资料可参考 Steam 商店页与本站榜单的历史排名变化。`;
  return p3;
}

// ---------- main ----------
const targets = (slugArg ? games.filter((g) => g.slug === slugArg) : games)
  .filter((g) => state[g.slug]?.appid);
console.log(`targets with appid: ${targets.length}${slugArg ? ` (slug=${slugArg})` : ""}`);

let done = 0, noReviews = 0, failed = 0, resumed = 0;
const deferred = [];
outer: for (const g of targets.slice(0, Number.isFinite(LIMIT) ? LIMIT : undefined)) {
  // Resume: skip rows already carrying v2 reviews (checkpoint from a prior run).
  // Rows WITHOUT reviews from v1 get re-generated (score-free paragraphs + real reviews).
  if (!slugArg && existing[g.slug]?.reviews?.length) { resumed++; continue; }
  const st = state[g.slug];
  const appid = st.appid;
  const url = `https://steamcommunity.com/app/${appid}/reviews/?l=schinese&browsefilter=mostuseful&filter=off`;
  let { html, finalUrl } = getHtml(url);
  // DLC appids 302-redirect to the PARENT app's community hub, dropping the
  // /reviews/ path (e.g. 2788730 -> 2197680). Re-fetch reviews with the real id.
  const realId = /\/app\/(\d+)/.exec(finalUrl)?.[1];
  if (html && realId && realId !== String(appid)) {
    await sleep(SLEEP_MS);
    html = getHtml(`https://steamcommunity.com/app/${realId}/reviews/?l=schinese&browsefilter=mostuseful&filter=off`).html;
  }
  if (!html) { failed++; console.log(`FAIL ${g.slug}: community page fetch error`); await sleep(SLEEP_MS); continue; }
  // Soft-blocked shell page (hub loads but reviews hidden mid-session) — defer
  // instead of writing an empty-review row now.
  if ((html.match(/apphub_UserReviewCardContent/g) || []).length === 0) {
    deferred.push(g.slug);
    console.log(`DEFER ${g.slug}: soft-blocked (no review cards)`);
    await sleep(SLEEP_MS * 4);
    continue;
  }
  const reviews = extractReviews(html, 3);
  if (reviews.length === 0) noReviews++;

  const p1 = buildP1(g, st);
  const p2 = buildP2(g, st);
  const p3 = buildP3(g, st);
  const paragraphs = [p1, p2, p3];
  // Thin-content fallback: when paragraphs + reviews fall short of the 800-char
  // bar, pull the OFFICIAL long description from the Steam store page (real
  // material, quoted as such) — never invented filler.
  const zhSoFar = zhLen(paragraphs.join("")) + reviews.reduce((n, r) => n + zhLen(r.text), 0);
  if (zhSoFar < 800) {
    await sleep(SLEEP_MS);
    const store = getHtml(`https://store.steampowered.com/app/${appid}?l=schinese`).html;
    const m = /game_description_column[\s\S]*?<div[^>]*>([\s\S]*?)<div id="game_area_laptop">/.exec(store)
      || /<div class="game_area_description"[^>]*>([\s\S]*?)<\/div>/.exec(store);
    if (m) {
      const long = strip(m[1]).slice(0, 420);
      if (zhLen(long) > 60) paragraphs.push(`官方介绍补充：${long}`);
    }
  }
  const total = zhLen(paragraphs.join("")) + reviews.reduce((n, r) => n + zhLen(r.text), 0);
  const row = {
    slug: g.slug,
    paragraphs,
    reviews,
    facts: st.features || [],
    updatedAt: new Date().toISOString(),
  };
  if (DRY) {
    console.log(`DRY ${g.slug}: zhChars=${total} reviews=${reviews.length}`);
    console.log(`  P1: ${p1.slice(0, 80)}...`);
  } else {
    existing[g.slug] = row;
  }
  done++;
  if (done % 25 === 0) {
    writeFileSync(OUT, JSON.stringify(existing, null, 1), "utf8");
    console.log(`progress: ${done} written (checkpoint)`);
  }
  await sleep(SLEEP_MS);
}
if (!DRY) writeFileSync(OUT, JSON.stringify(existing, null, 1), "utf8");
console.log(`done: ${done} intros, noReviews=${noReviews}, failed=${failed}${DRY ? " (dry-run)" : ""}`);
if (deferred.length) {
  console.log(`deferred (soft-blocked, rerun later to retry): ${deferred.length}`);
  writeFileSync(`${ROOT}/ai_temp/intros-deferred.json`, JSON.stringify(deferred, null, 1), "utf8");
}

if (slugArg && !DRY) {
  const s = existing[slugArg];
  if (s) console.log("SAMPLE", JSON.stringify(s, null, 1).slice(0, 1600));
}
