// Replace blog gradient covers with the featured game's real cover
// (first related game that has a local cover file). Verify files exist.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const posts = JSON.parse(readFileSync("src/data/blog_posts.json", "utf8"));
const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const bySlug = Object.fromEntries(games.map((x) => [x.slug, x]));
let changed = 0;

for (const p of posts) {
  const rel = p.relatedGameSlugsJson || [];
  const hit = rel.map((s) => bySlug[s]).find((g) => g && existsSync("public" + g.coverImage));
  if (!hit) { console.log("SKIP", p.slug, "(no related cover)"); continue; }
  if (p.coverImage === hit.coverImage) { console.log("OK  ", p.slug, "already"); continue; }
  console.log("SET ", p.slug, "->", hit.coverImage, `(${hit.titleEn})`);
  p.coverImage = hit.coverImage;
  changed++;
}

if (changed > 0) {
  writeFileSync("src/data/blog_posts.json", JSON.stringify(posts, null, 2) + "\n");
  console.log("changed:", changed, "| blog_posts.json written");
} else {
  console.log("nothing to change");
}
