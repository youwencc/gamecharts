// Inventory image weight: git-committed screenshots + local disk images
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const lsOut = spawnSync("git", ["ls-tree", "-r", "-l", "0161a87", "--", "public/images/screenshots"], { maxBuffer: 1 << 28, encoding: "utf8" }).stdout || "";
const sizes = [];
for (const line of lsOut.split("\n")) {
  const m = line.match(/\s(\d+)\t/);
  if (m) sizes.push(+m[1]);
}
const sum = (a) => a.reduce((x, y) => x + y, 0);
const fmt = (b) => (b / 1048576).toFixed(1) + "MB";
if (sizes.length) {
  sizes.sort((a, b) => a - b);
  console.log("GIT screenshots:", sizes.length, "files | total", fmt(sum(sizes)),
    "| avg", Math.round(sum(sizes) / sizes.length / 1024) + "KB",
    "| p50", Math.round(sizes[Math.floor(sizes.length / 2)] / 1024) + "KB",
    "| max", Math.round(sizes[sizes.length - 1] / 1024) + "KB");
  const b = [0, 0, 0, 0];
  for (const s of sizes) b[s < 50e3 ? 0 : s < 150e3 ? 1 : s < 400e3 ? 2 : 3]++;
  console.log("  buckets <50KB:", b[0], "| 50-150KB:", b[1], "| 150-400KB:", b[2], "| >400KB:", b[3]);
} else console.log("GIT screenshots: no size data");

const walk = (dir) => {
  let files = [];
  if (!fs.existsSync(dir)) return files;
  for (const e of fs.readdirSync(dir, { withFileTypes: true }))
    e.isDirectory() ? (files = files.concat(walk(path.join(dir, e.name)))) : files.push(path.join(dir, e.name));
  return files;
};
for (const dir of ["public/images/screenshots", "public/images/covers"]) {
  const f = walk(dir).filter((p) => /\.(jpe?g|png|webp)$/i.test(p));
  if (!f.length) { console.log("DISK", dir, ": empty/missing"); continue; }
  const sz = f.map((p) => fs.statSync(p).size);
  console.log("DISK", dir + ":", f.length, "files | total", fmt(sum(sz)), "| avg", Math.round(sum(sz) / sz.length / 1024) + "KB", "| max", Math.round(Math.max(...sz) / 1024) + "KB");
}
