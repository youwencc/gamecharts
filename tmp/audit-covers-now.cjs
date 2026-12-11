// Audit covers: missing file / still placeholder / broken coverImage path.
const fs = require("fs");
const games = JSON.parse(fs.readFileSync("src/data/games.json", "utf8"));
const issues = { missing: [], placeholder: [], external: [] };
for (const g of games) {
  const p = g.coverImage || "";
  if (!p) { issues.missing.push(g.slug + " (no coverImage field)"); continue; }
  if (!p.startsWith("/images/")) { issues.external.push(`${g.slug} -> ${p}`); continue; }
  const local = "public" + p;
  if (!fs.existsSync(local)) { issues.missing.push(`${g.slug} -> ${p}`); continue; }
  // placeholder = same file used by 3+ games
  const dupes = games.filter((x) => x.coverImage === p).length;
  if (dupes >= 3) issues.placeholder.push(`${g.slug} -> ${p} (shared by ${dupes})`);
}
console.log("games:", games.length);
console.log("missing files:", issues.missing.length); issues.missing.forEach((x) => console.log("  ", x));
console.log("placeholder(shared>=3):", issues.placeholder.length); issues.placeholder.forEach((x) => console.log("  ", x));
console.log("external urls:", issues.external.length); issues.external.forEach((x) => console.log("  ", x));
