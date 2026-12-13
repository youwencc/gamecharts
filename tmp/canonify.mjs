// Rewrite alternates.canonical literal paths to canonicalPath() in all pages.
import { readFileSync, writeFileSync } from "node:fs";

const files = [
  "src/app/page.tsx",
  "src/app/about/page.tsx",
  "src/app/contact/page.tsx",
  "src/app/blog/page.tsx",
  "src/app/charts/page.tsx",
  "src/app/charts/[slug]/page.tsx",
  "src/app/deals/page.tsx",
  "src/app/games/page.tsx",
  "src/app/games/[slug]/page.tsx",
  "src/app/tools/page.tsx",
  "src/app/tools/compare/page.tsx",
  "src/app/tools/random/page.tsx",
];

for (const f of files) {
  let s = readFileSync(f, "utf8");
  const before = s;
  // import
  if (!s.includes("canonicalPath")) {
    s = s.replace(
      /^(import[\s\S]*?from "@\/lib\/)/m,
      (m) => m + "" // placeholder no-op
    );
    // simpler: insert after first import line
    const lines = s.split("\n");
    const idx = lines.findIndex((l) => /^import /.test(l));
    lines.splice(idx + 1, 0, 'import { canonicalPath } from "@/lib/canonical";');
    s = lines.join("\n");
  }
  // alternates: { canonical: "X" } -> canonical: canonicalPath("X")
  s = s.replace(
    /alternates:\s*\{\s*canonical:\s*"([^"]+)"\s*\}/g,
    (_m, p1) => `alternates: { canonical: canonicalPath("${p1}") }`
  );
  // alternates: { canonical: `X` } template-literal form (detail pages)
  s = s.replace(
    /alternates:\s*\{\s*canonical:\s*`([^`]+)`\s*\}/g,
    (_m, p1) => `alternates: { canonical: canonicalPath(\`${p1}\`) }`
  );
  if (s !== before) {
    writeFileSync(f, s);
    console.log("canonicalized:", f);
  }
}
