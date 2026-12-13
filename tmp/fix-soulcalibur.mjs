// One-shot: soulcalibur-1998 dedicated cover (fighting theme) + audit.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const g = games.find((x) => x.slug === "soulcalibur-1998");
if (!g) { console.log("not found"); process.exit(1); }
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#1a1023"/><stop offset="0.55" stop-color="#7c2d12"/><stop offset="1" stop-color="#ea580c"/></linearGradient>
<radialGradient id="glow" cx="0.5" cy="0.35" r="0.7"><stop offset="0" stop-color="#fff" stop-opacity="0.25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="600" height="900" fill="url(#bg)"/><rect width="600" height="900" fill="url(#glow)"/>
<circle cx="300" cy="330" r="150" fill="#fff" opacity="0.08"/><circle cx="300" cy="330" r="105" fill="#fff" opacity="0.10"/>
<text x="300" y="380" font-size="120" text-anchor="middle" opacity="0.9">⚔</text>
<text x="300" y="560" font-size="34" letter-spacing="14" text-anchor="middle" fill="#fff" opacity="0.85" font-family="Arial">FIGHTING</text>
<text x="300" y="700" font-size="44" font-weight="bold" text-anchor="middle" fill="#fff" font-family="Arial">Soulcalibur</text>
<text x="300" y="760" font-size="20" letter-spacing="6" text-anchor="middle" fill="#fff" opacity="0.6" font-family="Arial">GAMECHARTS.CC</text></svg>`;
await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile("public/images/covers/soulcalibur-1998.jpg");
g.coverImage = "/images/covers/soulcalibur-1998.jpg";
writeFileSync("src/data/games.json", JSON.stringify(games, null, 2) + "\n");
// audit
const imgs = new Set(games.map((x) => x.coverImage));
const shared = [...imgs].filter((p) => games.filter((x) => x.coverImage === p).length >= 2);
console.log("shared covers remaining:", shared.length ? shared : "none");
console.log("soulcalibur ->", g.coverImage);
