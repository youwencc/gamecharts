// Add alternates.canonical to page metadata blocks that lack it.
// Pattern: insert after "export const metadata: Metadata = {" opening line
// only if no canonical exists in the file.
import { readFileSync, writeFileSync } from "node:fs";

const pages = {
  "src/app/about/page.tsx": "/about",
  "src/app/contact/page.tsx": "/contact",
  "src/app/blog/page.tsx": "/blog",
  "src/app/charts/page.tsx": "/charts",
  "src/app/deals/page.tsx": "/deals",
  "src/app/games/page.tsx": "/games",
  "src/app/tools/page.tsx": "/tools",
  "src/app/tools/compare/page.tsx": "/tools/compare",
  "src/app/tools/random/page.tsx": "/tools/random",
};

for (const [file, path] of Object.entries(pages)) {
  let s = readFileSync(file, "utf8");
  if (/canonical/.test(s)) { console.log("skip (has canonical):", file); continue; }
  const re = /(export const metadata: Metadata = \{\n)/;
  if (!re.test(s)) { console.log("PATTERN MISS:", file); continue; }
  s = s.replace(re, `$1  alternates: { canonical: "${path}" },\n`);
  writeFileSync(file, s);
  console.log("canonical added:", file, "->", path);
}
