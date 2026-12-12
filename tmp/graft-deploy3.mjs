// One-off: graft the 18 files that differ from remote onto remote master via
// GitHub API, then dispatch the deploy workflow. Local and remote histories
// are unrelated (no merge base) so a normal push is rejected.
// Run from repo root: node tmp/graft-deploy2.mjs  (auth via `gh` keyring token)
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const token = execSync("gh auth token").toString().trim();
const REPO = "youwencc/gamecharts";
const API = "https://api.github.com";
const baseTree = "1a2c9d6a24fa0cd25386add928d98c0a08d06ae3"; // tree sha of remote HEAD 743b695 (post CI data commit)

// Code/config only — src/data stays at the remote's CI-refreshed state; the
// CI rebuilds data itself on every run.
const files = [
  ".github/workflows/gamecharts-pipeline.yml",
  "src/app/games/[slug]/page.tsx",
  "src/components/AppProvider.tsx",
  "src/components/ChartView.tsx",
  "src/lib/constants.ts",
  "src/lib/queries.ts",
  "src/app/globals.css",
  "tools/backfill-prices-specs.mjs",
  "tools/build-all.mjs",
  "public/_headers",
  "package.json",
  "package-lock.json",
  "tools/backfill-steam-reviews.mjs",
  "src/app/blog/[slug]/page.tsx",
  "src/app/page.tsx",
  "src/components/BlogListClient.tsx",
];

async function api(method, url, body) {
  const res = await fetch(API + url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "graft-deploy2",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) {
    console.error("API FAIL", method, url, res.status, JSON.stringify(json).slice(0, 400));
    process.exit(1);
  }
  return json;
}

const shas = [];
for (const p of files) {
  const path = p.trim(); // tolerate stray spaces in the list
  const content = readFileSync(path);
  const blob = await api("POST", `/repos/${REPO}/git/blobs`, {
    content: content.toString("base64"),
    encoding: "base64",
  });
  console.log("blob uploaded:", path, blob.sha.slice(0, 10));
  shas.push({ path, mode: "100644", type: "blob", sha: blob.sha });
}
const tree = await api("POST", `/repos/${REPO}/git/trees`, { base_tree: baseTree, tree: shas });
console.log("tree created:", tree.sha);

const commit = await api("POST", `/repos/${REPO}/git/commits`, {
  message: "fix: visible scrollbar (exit overlay mode) + data refresh + cache headers",
  tree: tree.sha,
  parents: ["743b695084192a4b14dcf45226db89a7a43baf6e"],
});
console.log("commit created:", commit.sha);

await api("PATCH", `/repos/${REPO}/git/refs/heads/master`, { sha: commit.sha });
console.log("master ref updated ->", commit.sha);

// Dispatch the deploy pipeline (builds from remote master in CI).
await api("POST", `/repos/${REPO}/actions/workflows/gamecharts-pipeline.yml/dispatches`, {
  ref: "master",
}).then((r) => console.log("dispatch status:", r.status));
