// Restore screenshots deleted by commit 07337c36 (which removed 294 jpgs while
// claiming to only add a baidu meta tag). Pulls blobs from the parent commit
// tree via GitHub API, saves locally, then grafts them back onto remote master.
// Usage: node tmp/restore-screenshots.mjs [--fetch] [--graft]
//   --fetch : download the 294 blobs from parent commit into public/images/screenshots/
//   --graft : upload local screenshots dir back to remote master (base64 blobs)
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const REPO = "youwencc/gamecharts";
const BAD_COMMIT = "07337c36";
const arg = (k) => process.argv.includes(`--${k}`);
const gh = (url, bin) =>
  execSync(`gh api "${url}"${bin ? " > " + bin : ""}`, { maxBuffer: 64 * 1024 * 1024, encoding: bin ? "buffer" : "utf8" });

async function main() {
  // 1. find parent commit of the bad commit
  const bad = JSON.parse(gh(`repos/${REPO}/commits/${BAD_COMMIT}`));
  const parent = bad.parents[0].sha;
  console.log("bad commit:", bad.sha.slice(0, 8), "| restoring from parent:", parent.slice(0, 8));

  // 2. recursive tree of parent -> list screenshots blobs
  const tree = JSON.parse(gh(`repos/${REPO}/git/trees/${parent}?recursive=1`));
  const shots = tree.tree.filter((t) => t.type === "blob" && t.path.startsWith("public/images/screenshots/"));
  console.log("parent tree screenshots blobs:", shots.length);
  if (!shots.length) process.exit(1);

  if (arg("fetch")) {
    mkdirSync("public/images/screenshots", { recursive: true });
    let ok = 0, fail = 0;
    for (let i = 0; i < shots.length; i++) {
      const t = shots[i];
      const name = t.path.replace("public/images/screenshots/", "");
      const dest = join("public/images/screenshots", name);
      if (existsSync(dest) && statSync(dest).size > 1000) { ok += 1; continue; } // resume: already restored
      try {
        gh(`repos/${REPO}/git/blobs/${t.sha}`, "tmp/blob-b64.txt");
        // API returns {"sha":...,"content":"<base64>"} — parse and decode ONLY
        // the content field (decoding the whole JSON produced garbage).
        const j = JSON.parse(readFileSync("tmp/blob-b64.txt", "utf8"));
        writeFileSync(dest, Buffer.from(j.content.replace(/\s/g, ""), "base64"));
        ok += 1;
      } catch (e) {
        fail += 1;
        if (fail <= 3) console.log("FAIL", name, String(e.message).slice(0, 60));
      }
      if ((i + 1) % 40 === 0) console.log(`  ${i + 1}/${shots.length} ok=${ok} fail=${fail}`);
    }
    console.log(`fetch done: ok=${ok} fail=${fail}`);
    const files = readdirSync("public/images/screenshots");
    let bytes = 0, jpeg = 0;
    for (const f of files) { const b = statSync(join("public/images/screenshots", f)); bytes += b.size; const head = readFileSync(join("public/images/screenshots", f)).subarray(0, 3).toString("hex"); if (head === "ffd8ff") jpeg += 1; }
    console.log(`verify: ${files.length} files | JPEG header: ${jpeg} | total ${(bytes / 1048576).toFixed(1)}MB`);
  }

  if (arg("graft")) {
    const files = readdirSync("public/images/screenshots").filter((f) => f.endsWith(".jpg"));
    console.log("graft:", files.length, "jpgs");
    // fetch latest remote head
    const ref = JSON.parse(gh(`repos/${REPO}/git/ref/heads/master`));
    const head = JSON.parse(gh(`repos/${REPO}/git/commits/${ref.object.sha}`));
    // create blobs
    const blobs = [];
    for (let i = 0; i < files.length; i++) {
      const content = readFileSync(join("public/images/screenshots", files[i])).toString("base64");
      const res = JSON.parse(execSync(
        `gh api repos/${REPO}/git/blobs -f content="${content}" -f encoding="base64"`,
        { maxBuffer: 64 * 1024 * 1024, encoding: "utf8" }
      ));
      blobs.push({ path: `public/images/screenshots/${files[i]}`, sha: res.sha, mode: "100644", type: "blob" });
      if ((i + 1) % 40 === 0) console.log(`  blobs ${i + 1}/${files.length}`);
    }
    // tree on top of remote head tree
    const baseTree = JSON.parse(gh(`repos/${REPO}/git/trees/${head.tree.sha}?recursive=0`));
    const payload = { base_tree: baseTree.sha, tree: blobs };
    writeFileSync("tmp/graft-tree-payload.json", JSON.stringify(payload));
    const newTree = JSON.parse(execSync(
      `gh api repos/${REPO}/git/trees -H "Content-Type: application/json" --input tmp/graft-tree-payload.json`,
      { maxBuffer: 32 * 1024 * 1024, encoding: "utf8" }
    ));
    console.log("tree:", newTree.sha.slice(0, 10));
    // commit + ref
    const commitPayload = { message: "restore screenshots removed by 07337c36", tree: newTree.sha, parents: [head.sha] };
    writeFileSync("tmp/graft-commit-payload.json", JSON.stringify(commitPayload));
    const newCommit = JSON.parse(execSync(
      `gh api repos/${REPO}/git/commits -H "Content-Type: application/json" --input tmp/graft-commit-payload.json`,
      { encoding: "utf8" }
    ));
    console.log("commit:", newCommit.sha.slice(0, 10));
    const refPayload = { sha: newCommit.sha, force: false };
    writeFileSync("tmp/graft-ref-payload.json", JSON.stringify(refPayload));
    execSync(`gh api repos/${REPO}/git/refs/heads/master -H "Content-Type: application/json" --input tmp/graft-ref-payload.json -X PATCH`, { encoding: "utf8" });
    console.log("master ref updated ->", newCommit.sha.slice(0, 8));
  }
}
main().catch((e) => { console.error("FATAL", e.message); process.exit(1); });
