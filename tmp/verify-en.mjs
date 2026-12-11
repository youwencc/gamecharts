// Verify /en mirror pages: titles are English, canonicals point at /en/.
import { readFileSync, existsSync } from "node:fs";

const pages = [
  "out/en/index.html",
  "out/en/about.html",
  "out/en/charts.html",
  "out/en/charts/top-100.html",
  "out/en/charts/new-100.html",
  "out/en/charts/latest-90.html",
  "out/en/games.html",
  "out/en/deals.html",
  "out/en/games/baldurs-gate-3.html",
  "out/en/contact.html",
];

for (const p of pages) {
  if (!existsSync(p)) {
    console.log("MISSING:", p);
    continue;
  }
  const h = readFileSync(p, "utf8");
  const t = h.match(/<title>(.*?)<\/title>/);
  const c = h.match(/<link rel="canonical" href="([^"]+)"/);
  const en = /[Global|Top 100|New Releases|Price]/.test(t ? t[1] : "");
  console.log(
    p.replace("out/en/", "").padEnd(24),
    "| title-en:", en ? "Y" : "N",
    "| canon:", c ? c[1] : "none"
  );
}
