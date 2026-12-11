// Full-page SEO audit over out/ build artifacts.
import { readFileSync, existsSync } from "node:fs";

const s = readFileSync("out/sitemap.xml", "utf8");
const urls = [...s.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
console.log("sitemap urls:", urls.length);

const pages = [
  "index.html", "about.html", "blog.html", "charts.html",
  "charts/top-100.html", "charts/new-100.html", "charts/steam.html",
  "contact.html", "deals.html", "games.html",
  "tools.html", "tools/compare.html", "tools/random.html",
  "watchlist.html", "games/baldurs-gate-3.html",
];
for (const p of pages) {
  const f = "out/" + p;
  if (!existsSync(f)) { console.log("MISSING:", p); continue; }
  const h = readFileSync(f, "utf8");
  const title = h.match(/<title>(.*?)<\/title>/);
  const desc = h.match(/name="description" content="([^"]*)"/);
  const can = h.match(/rel="canonical" href="([^"]*)"/);
  const robots = h.match(/name="robots" content="([^"]*)"/);
  const ld = (h.match(/application\/ld\+json/g) || []).length;
  const ogImg = h.match(/property="og:image"/) ? 1 : 0;
  const h1 = (h.match(/<h1[\s>]/g) || []).length;
  console.log(
    p.padEnd(28),
    "title:", title ? title[1].length + "ch" : "NONE",
    "| desc:", desc ? desc[1].length + "ch" : "NONE",
    "| canon:", can ? "Y" : "N",
    "| robots:", robots ? robots[1] : "default",
    "| ld:", ld,
    "| ogimg:", ogImg,
    "| h1:", h1
  );
}
// sample game pages for hreflang / alt coverage
const g1 = readFileSync("out/games/baldurs-gate-3.html", "utf8");
console.log("\n-- detail page extras --");
console.log("hreflang:", g1.includes("hreflang"), "| faq ld:", g1.includes("FAQPage"), "| videogame ld:", g1.includes("VideoGame"));
const noAlt = (g1.match(/<img(?![^>]*alt=)[^>]*>/g) || []).length;
console.log("img without alt:", noAlt);
