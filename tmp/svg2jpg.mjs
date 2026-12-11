// Convert tmp/covers-svg/*.svg to public/images/covers/<slug>.jpg via sharp, update games.json.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import sharp from "sharp";

const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const svgs = readdirSync("tmp/covers-svg").filter((f) => f.endsWith(".svg"));
let done = 0;
for (const f of svgs) {
  const slug = f.replace(".svg", "");
  const g = games.find((x) => x.slug === slug);
  if (!g) continue;
  await sharp(joinIfSafe(slug)).jpeg({ quality: 82 }).toFile(`public/images/covers/${slug}.jpg`);
  g.coverImage = `/images/covers/${slug}.jpg`;
  done++;
  console.log("jpg:", slug);
}
function joinIfSafe(slug) { return `tmp/covers-svg/${slug}.svg`; }
writeFileSync("src/data/games.json", JSON.stringify(games, null, 2) + "\n");
console.log("converted:", done, "| games.json updated");
