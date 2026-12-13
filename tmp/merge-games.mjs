// 三路字段级合并 games.json：base(共同祖先) / local(含截图回填) / remote(RAWG 每周刷新)
// 规则：字段值与 base 比，谁变了取谁；两边都变且不同，local 优先。
import fs from "node:fs";

const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const base = read("tmp/games-base.json");
const local = read("src/data/games.json");
const remote = read("tmp/games-remote.json");

const idx = (arr) => new Map(arr.map((g) => [g.slug, g]));
const ib = idx(base), il = idx(local), ir = idx(remote);

const changed = (b, v) => JSON.stringify(b) !== JSON.stringify(v);

// 1) 键集合并（以 slug 为准）
const slugs = [];
for (const g of base) slugs.push(g.slug);
for (const g of remote) if (!ib.has(g.slug) && !slugs.includes(g.slug)) slugs.push(g.slug);
for (const g of local) if (!slugs.includes(g.slug)) slugs.push(g.slug);

const merged = [];
let conflict = 0, fieldStats = {};
for (const slug of slugs) {
  const b = ib.get(slug), l = il.get(slug), r = ir.get(slug);
  // 新增条目：远端新游戏或本地新游戏
  if (!b) { merged.push(l ?? r); continue; }
  const out = { ...b };
  const keys = new Set([...Object.keys(b), ...(l ? Object.keys(l) : []), ...(r ? Object.keys(r) : [])]);
  for (const k of keys) {
    const bv = b[k], lv = l ? l[k] : undefined, rv = r ? r[k] : undefined;
    const lMod = l && changed(bv, lv);
    const rMod = r && changed(bv, rv);
    if (lMod && rMod && JSON.stringify(lv) !== JSON.stringify(rv)) {
      conflict++;
      fieldStats[k] = (fieldStats[k] || 0) + 1;
    }
    if (lMod || (lv !== undefined && r === undefined)) out[k] = lv;
    else if (rMod || (rv !== undefined && l === undefined)) out[k] = rv;
    // 都没改：保持 base 值
  }
  merged.push(out);
}

const cnt = (arr) => arr.filter((g) => Array.isArray(g.screenshotsJson) && g.screenshotsJson.length > 0).length;
fs.writeFileSync("tmp/games-merged.json", JSON.stringify(merged, null, 2) + "\n");
console.log("merged entries:", merged.length, "| withShots:", cnt(merged));
console.log("conflict fields:", fieldStats);
console.log("sanity: local", local.length, cnt(local), "| remote", remote.length, cnt(remote), "| base", base.length, cnt(base));
