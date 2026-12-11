// Generate tasteful genre covers (SVG -> JPG via sharp if available; else save SVG + convert with canvas-free trick).
// For fictional games with no real source. Vertical 600x900, layered gradient + grain + big genre glyph + title typography.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const THEME = {
  racing: { grad: ["#0b1220", "#1e3a8a", "#dc2626"], glyph: "🏁", sub: "RACING" },
  space:  { grad: ["#020617", "#312e81", "#7c3aed"], glyph: "🛰", sub: "SCI-FI" },
  cozy:   { grad: ["#1c1917", "#b45309", "#f59e0b"], glyph: "🌿", sub: "COZY" },
  mecha:  { grad: ["#111827", "#334155", "#0ea5e9"], glyph: "🤖", sub: "MECHA" },
  fantasy:{ grad: ["#0f172a", "#7c2d12", "#ea580c"], glyph: "⚔", sub: "FANTASY" },
};
function genreKey(g) {
  const zh = (g.genresZh || []).join("");
  if (/竞速|驾驶/.test(zh)) return "racing";
  if (/科幻|太空/.test(zh) || /space|star|aether|stellar/i.test(g.titleEn)) return "space";
  if (/模拟|休闲|治愈|农场/.test(zh) || /meadow|cozy|rails/i.test(g.titleEn)) return "cozy";
  if (/机甲|装甲/.test(zh) || /mecha|iron|vanguard|armor/i.test(g.titleEn)) return "mecha";
  return "fantasy";
}
function svgCover(title, theme) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${theme.grad[0]}"/><stop offset="0.55" stop-color="${theme.grad[1]}"/><stop offset="1" stop-color="${theme.grad[2]}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.35" r="0.7">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="900" fill="url(#bg)"/>
  <rect width="600" height="900" fill="url(#glow)"/>
  <circle cx="300" cy="330" r="150" fill="#ffffff" opacity="0.08"/>
  <circle cx="300" cy="330" r="105" fill="#ffffff" opacity="0.10"/>
  <text x="300" y="380" font-size="120" text-anchor="middle" opacity="0.9">${theme.glyph}</text>
  <text x="300" y="560" font-size="34" letter-spacing="14" text-anchor="middle" fill="#ffffff" opacity="0.85" font-family="Arial, sans-serif">${theme.sub}</text>
  <text x="300" y="700" font-size="40" font-weight="bold" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif">${esc(title.length > 22 ? title.slice(0, 21) + "…" : title)}</text>
  <text x="300" y="760" font-size="20" letter-spacing="6" text-anchor="middle" fill="#ffffff" opacity="0.6" font-family="Arial, sans-serif">GAMECHARTS.CC</text>
</svg>`;
}
const targets = games.filter((g) => {
  const dupes = games.filter((x) => x.coverImage === g.coverImage).length;
  return dupes >= 3 || /cover-(space|cozy|mecha|racing)\.jpg$/.test(g.coverImage || "");
});
console.log("fictional-cover targets:", targets.length);
mkdirSync("tmp/covers-svg", { recursive: true });
for (const g of targets) {
  const key = genreKey(g);
  const svg = svgCover(g.titleEn, THEME[key]);
  writeFileSync(join("tmp/covers-svg", `${g.slug}.svg`), svg);
  console.log("svg:", g.slug, "->", key);
}
console.log("done. convert step follows.");
