// Backfill gameplay screenshots from Steam appdetails API for games with no
// screenshots. Only touches games whose screenshotsJson is empty.
//  - 77 games have a Steam appid (from tmp/enrich-state.json Pass A)
//  - 29 games have no appid (console exclusives / unlisted) — skipped here;
//    they need the RAWG channel once the new API key is in place.
// Reads  tmp/remote-games.json  (603 games, remote truth)
// Writes tmp/steam-shots-manifest.json (what was downloaded, for review)
//        tmp/remote-games.json  (screenshotsJson patched in place)
//        public/images/screenshots/<slug>-<shotid>.jpg
// Usage: node tmp/backfill-steam-shots.mjs [--limit=N] [--dry-run]
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const PROXY = ["-x", "socks5h://127.0.0.1:10808", "--ssl-no-revoke"];
const UA = ["-A", "Mozilla/5.0 gamecharts-pipeline"];
const GAMES = "tmp/remote-games.json";
const STATE = "tmp/enrich-state.json";
const OUT_DIR = "public/images/screenshots";
const MANIFEST = "tmp/steam-shots-manifest.json";

const arg = (name, dflt) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? parseInt(a.split("=")[1], 10) : dflt;
};
const LIMIT = arg("limit", 0);
const DRY = process.argv.includes("--dry-run");
fs.mkdirSync(OUT_DIR, { recursive: true });

const games = JSON.parse(fs.readFileSync(GAMES, "utf8"));
const state = JSON.parse(fs.readFileSync(STATE, "utf8"));

const curlText = (url, dest) => {
  const r = spawnSync(
    "curl",
    [...PROXY, ...UA, "--max-time", "40", "-sS", "-L", url, "-o", dest],
    { encoding: "buffer", maxBuffer: 20 * 1024 * 1024 }
  );
  return r.status === 0 && fs.existsSync(dest) && fs.statSync(dest).size > 5000;
};

const curlJson = (url) => {
  const r = spawnSync(
    "curl",
    [...PROXY, ...UA, "--max-time", "25", "-sS", url],
    { encoding: "buffer", maxBuffer: 10 * 1024 * 1024 }
  );
  if (r.status !== 0 || !r.stdout || !r.stdout.length) return null;
  try {
    return JSON.parse(r.stdout.toString("utf8"));
  } catch {
    return null;
  }
};

const isJpeg = (f) => {
  try {
    const fd = fs.openSync(f, "r");
    const b = Buffer.alloc(3);
    fs.readSync(fd, b, 0, 3, 0);
    fs.closeSync(fd);
    return b.toString("hex") === "ffd8ff";
  } catch {
    return false;
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const todo = games
    .filter((g) => !g.screenshotsJson || g.screenshotsJson.length === 0)
    .filter((g) => state[g.slug] && state[g.slug].appid)
    .map((g) => ({ slug: g.slug, appid: state[g.slug].appid, title: g.titleEn || g.titleZh, ref: g }));
  console.log(`todo: ${todo.length} games (steam appid channel)`);
  const run = LIMIT > 0 ? todo.slice(0, LIMIT) : todo;

  const manifest = [];
  let okGames = 0;
  let failGames = 0;
  let totalShots = 0;

  for (const [i, t] of run.entries()) {
    const j = curlJson(
      `https://store.steampowered.com/api/appdetails?appids=${t.appid}&cc=us&l=english`
    );
    const d = j && j[t.appid] && j[t.appid].success ? j[t.appid].data : null;
    const shots = d && Array.isArray(d.screenshots) ? d.screenshots : [];
    // Steam screenshot[0] often duplicates the header art; keep from index 0
    // anyway but cap at 5 — covers use a separate channel.
    const take = shots.slice(0, 5);
    if (!take.length) {
      manifest.push({ slug: t.slug, appid: t.appid, ok: false, reason: shots.length ? "no shots" : "appdetails failed" });
      failGames++;
      console.log(`  ${i + 1}/${run.length} FAIL ${t.slug} (${t.appid})`);
      await sleep(600);
      continue;
    }
    const saved = [];
    for (const s of take) {
      // path_full: .../1920x1080/xxx.jpg — file name is the last segment
      const url = s.path_full;
      const fname = `${t.slug}-${s.id}.jpg`;
      const dest = `${OUT_DIR}/${fname}`;
      if (DRY) {
        saved.push(fname);
        continue;
      }
      if (fs.existsSync(dest) && isJpeg(dest)) {
        saved.push(fname);
        continue;
      }
      if (curlText(url, dest) && isJpeg(dest)) {
        saved.push(fname);
        totalShots++;
      } else {
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
      }
      await sleep(300);
    }
    if (saved.length >= 2) {
      if (!DRY) {
        t.ref.screenshotsJson = saved.map((f) => `/images/screenshots/${f}`);
        fs.writeFileSync(GAMES, JSON.stringify(games, null, 2) + "\n");
      }
      manifest.push({ slug: t.slug, appid: t.appid, ok: true, shots: saved });
      okGames++;
      console.log(`  ${i + 1}/${run.length} OK ${t.slug}: ${saved.length} shots`);
    } else {
      manifest.push({ slug: t.slug, appid: t.appid, ok: false, reason: "downloads failed" });
      failGames++;
      console.log(`  ${i + 1}/${run.length} FAIL ${t.slug} (downloads ${saved.length})`);
    }
    await sleep(600);
  }

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`done. ok=${okGames} fail=${failGames} shots=${totalShots}${DRY ? " (dry-run)" : ""}`);
}

main().catch((e) => {
  console.error("FATAL", e.message);
  process.exit(1);
});
