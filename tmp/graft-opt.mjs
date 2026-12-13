// Graft 9 changed files into HEAD tree without touching any blob.
// Why: partial clone (blob:none) + 1950 screenshot blobs missing on disk =>
// git status/add try lazy-fetch over proxy and hang. Tree ops never need blobs.
import { spawnSync } from "node:child_process";

const run = (args, input) => {
  const r = spawnSync("git", ["-c", "remote.origin.promisor=false", ...args], {
    input, maxBuffer: 1 << 28, encoding: "utf8",
  });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr}`);
  return r.stdout;
};

const FILES = [
  ["tools/optimize-images.mjs", true],
  ["tools/build-all.mjs", false],
  ["package.json", false],
  ["package-lock.json", false],
  ["public/_headers", false],
  ["src/components/BlogListClient.tsx", false],
  ["src/components/ChartView.tsx", false],
  ["src/app/page.tsx", false],
  ["src/app/blog/[slug]/page.tsx", false],
];

// blob oids for all changed files (local files, no network)
const oidOf = {};
for (const [p] of FILES) oidOf[p] = run(["hash-object", "-w", p]).trim();

const lsTree = (treeSha) => run(["ls-tree", treeSha]);
const mktree = (text) => run(["mktree"], text).trim();

// replace or append one entry line in a tree listing
const upsert = (treeText, name, newOid, isAdd) => {
  const lines = treeText.split("\n").filter(Boolean);
  const kept = lines.filter((l) => !l.endsWith("\t" + name));
  if (!isAdd && kept.length === lines.length)
    throw new Error(`entry not found for replace: ${name}`);
  kept.push(`100644 blob ${newOid}\t${name}`);
  return kept.join("\n") + "\n";
};

// recursively rebuild tree for a path prefix; returns new tree sha
const build = (prefix) => {
  // prefix: array like ["src","app"] ; "" for root
  const path = prefix.join("/");
  const base = path ? `HEAD:${path}` : "HEAD^{tree}";
  let text;
  try {
    text = lsTree(base);
  } catch (e) {
    text = ""; // directory exists on disk only (new dir)
  }
  // direct file changes at this level
  for (const [p, isAdd] of FILES) {
    const segs = p.split("/");
    if (segs.length === prefix.length + 1 && segs.slice(0, prefix.length).join("/") === path) {
      text = upsert(text, segs[prefix.length], oidOf[p], isAdd);
    }
  }
  // subtree changes below this level
  const subPrefixes = new Set();
  for (const [p] of FILES) {
    const segs = p.split("/");
    if (segs.length > prefix.length + 1 && segs.slice(0, prefix.length).join("/") === path) {
      subPrefixes.add(segs[prefix.length]);
    }
  }
  for (const sub of subPrefixes) {
    const oldSubSha = (text.split("\n").find((l) => l.endsWith("\t" + sub)) || "").match(/tree ([0-9a-f]{40})/)?.[1];
    const newSubSha = build([...prefix, sub]);
    text = oldSubSha
      ? text.replace(`tree ${oldSubSha}\t${sub}`, `tree ${newSubSha}\t${sub}`)
      : upsert(text, sub, newSubSha, true).replace(`100644 blob ${newSubSha}\t${sub}`, `040000 tree ${newSubSha}\t${sub}`);
  }
  return mktree(text);
};

const rootNew = build([]);
const parent = run(["rev-parse", "HEAD"]).trim();
const commit = run(
  ["commit-tree", rootNew, "-p", parent,
   "-m", "perf: build-time image compression + lazy loading + image cache headers"],
).trim();
run(["update-ref", "refs/heads/master", commit, parent]);
console.log("parent=" + parent);
console.log("COMMITTED=" + commit);
