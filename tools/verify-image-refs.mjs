// Image integrity guard for CI (append-only discipline).
// Fails the workflow when:
//   1) any game references an image file that does not exist in public/images
//      (broken links would ship to production), or
//   2) the live game row count SHRANK vs origin/master (rows were lost —
//      scheduled runs may add games, never remove or replace them).
// Exits 0 silently when everything is intact so re-runs stay quiet.
// Usage: node tools/verify-image-refs.mjs
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const problems = [];

// 1) every referenced image must exist on disk
let missing = 0;
const sample = [];
for (const g of games) {
  const refs = [g.coverImage, ...(g.screenshotsJson || [])].filter(Boolean);
  for (const ref of refs) {
    const p = "public" + ref;
    if (!existsSync(p)) {
      missing++;
      if (sample.length < 10) sample.push(`${g.slug}: ${ref}`);
    }
  }
}
if (missing > 0) problems.push(`missing image files: ${missing}\n` + sample.join("\n"));

// 2) game row count must never shrink vs origin/master (skip if ref missing)
try {
  execSync("git rev-parse --verify origin/master", { stdio: "ignore" });
  const remoteRaw = execSync("git show origin/master:src/data/games.json", {
    encoding: "utf8",
    maxBuffer: 1 << 29,
  });
  const remoteCount = JSON.parse(remoteRaw).length;
  if (games.length < remoteCount) {
    problems.push(`game rows shrank: local ${games.length} < origin/master ${remoteCount}`);
  }
} catch {
  // origin/master unavailable (local run / fresh repo) — skip baseline check
}

if (problems.length > 0) {
  console.error("IMAGE INTEGRITY GUARD FAILED:\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`image integrity ok: ${games.length} games, all referenced images present`);
