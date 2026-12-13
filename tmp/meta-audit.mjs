// Fix canonical missing on static pages: audit which app pages export metadata.
import { readFileSync } from "node:fs";

const targets = [
  "src/app/page.tsx",
  "src/app/about/page.tsx",
  "src/app/contact/page.tsx",
  "src/app/blog/page.tsx",
  "src/app/charts/page.tsx",
  "src/app/charts/[slug]/page.tsx",
  "src/app/deals/page.tsx",
  "src/app/games/page.tsx",
  "src/app/tools/page.tsx",
  "src/app/tools/compare/page.tsx",
  "src/app/tools/random/page.tsx",
];

for (const f of targets) {
  let s;
  try { s = readFileSync(f, "utf8"); } catch { console.log(f, "-> NOT FOUND"); continue; }
  const hasMeta = /export const metadata[\s:=]/.test(s) || /generateMetadata/.test(s);
  const hasCanon = /alternates:\s*\{|canonical/.test(s);
  const hasOg = /openGraph/.test(s);
  console.log(f.padEnd(34), "meta:", hasMeta ? "Y" : "N", "| canonical:", hasCanon ? "Y" : "N", "| og:", hasOg ? "Y" : "N");
}
