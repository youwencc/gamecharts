// Download games.json from GitHub raw (large file: use raw URL, not contents API base64).
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const buf = execSync(
  "gh api repos/youwencc/gamecharts/contents/src/data/games.json -H \"Accept: application/vnd.github.raw+json\"",
  { maxBuffer: 64 * 1024 * 1024 }
);
writeFileSync("src/data/games.json", buf);
console.log("saved", buf.length, "bytes");
