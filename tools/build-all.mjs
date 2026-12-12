// Build both locales into out/: zh at root, en mirror under out/en/.
// The en build redirects its export dir via NEXT_EXPORT_STAGE (distDir in
// next.config.ts); NEXT_PUBLIC_LOCALE=en drives server-copy, NEXT_PUBLIC_BASE_PATH=/en
// makes every Link/asset resolve under /en/ so the mirror is self-contained.
// execSync always passes cwd: project root — bare `npx next build` resolves
// tailwind from the parent workspace otherwise.
import { execSync } from "node:child_process";
import { cpSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EN = "dist/en";

// 1) zh build straight to out/
execSync("npx next build", { stdio: "inherit", cwd: ROOT });

// 2) en build to its own export dir, then copy under out/en
rmSync(join(ROOT, EN), { recursive: true, force: true });
execSync("npx next build", {
  stdio: "inherit",
  cwd: ROOT,
  env: {
    ...process.env,
    NEXT_PUBLIC_LOCALE: "en",
    NEXT_PUBLIC_BASE_PATH: "/en",
    NEXT_EXPORT_STAGE: EN,
  },
});

cpSync(join(ROOT, EN), join(ROOT, "out/en"), { recursive: true });
if (!existsSync(join(ROOT, "out/en/index.html")))
  throw new Error("en mirror missing out/en/index.html");

// 3) Compress images in out/ (covers 640px / shots 1280px) before deploy.
//    public/ originals stay untouched; big RAWG downloads never ship as-is.
execSync("node tools/optimize-images.mjs", { stdio: "inherit", cwd: ROOT });

console.log("done: out/ (zh root) + out/en/ (en mirror)");
