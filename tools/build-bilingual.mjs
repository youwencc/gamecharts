// Bilingual static build: two passes, merge EN output under out/en/.
// zh pass uses default env; en pass sets NEXT_PUBLIC_LOCALE=en.
// Usage: node tools/build-bilingual.mjs
import { execSync } from "node:child_process";
import { existsSync, renameSync, rmSync, mkdirSync, cpSync } from "node:fs";

const run = (cmd, env) =>
  execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } });

// Pass 1: zh (default)
run("npx next build");
if (!existsSync("out")) throw new Error("zh build produced no out/");
rmSync("tmp/out-zh", { recursive: true, force: true });
mkdirSync("tmp", { recursive: true });
renameSync("out", "tmp/out-zh");

// Pass 2: en
run("npx next build", { NEXT_PUBLIC_LOCALE: "en" });
if (!existsSync("out")) throw new Error("en build produced no out/");

// Merge: out/en = en build; out = zh build
cpSync("out", "tmp/out-en", { recursive: true });
rmSync("out", { recursive: true, force: true });
renameSync("tmp/out-zh", "out");
mkdirSync("out/en", { recursive: true });
// EN mirror keeps _next assets from zh root (hashes identical across passes? no —) 
// Each build has its own asset hashes; keep EN _next under out/en/_next
cpSync("tmp/out-en/_next", "out/en/_next", { recursive: true });
for (const entry of existsSync("tmp/out-en") ? require("node:fs").readdirSync("tmp/out-en") : []) {
  if (entry === "_next") continue;
  cpSync(`tmp/out-en/${entry}`, `out/en/${entry}`, { recursive: true });
}
rmSync("tmp/out-en", { recursive: true, force: true });
console.log("bilingual build done: out/ (zh) + out/en/ (en)");
