// One-off: graft local perf commit blobs onto remote master via GitHub API.
// Local and remote histories are unrelated (no merge base), so a normal push
// is rejected. This creates a new commit on top of remote HEAD containing the
// 5 changed files from local commit a3d6afd, then moves the master ref.
// Run from repo root: node tmp/graft-deploy.mjs   (token in tmp/gh-token.txt)
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const token = readFileSync("tmp/gh-token.txt", "utf8").trim();
const REPO = "youwencc/gamecharts";
const API = "https://api.github.com";
const baseTree = "57954e09f4fc9f5f38709ee96fec68a1579aa0a8"; // tree of remote HEAD 36a8044
const remoteHead = "36a804401d235fc47d7b7d531df0acd83f3c3af9";
const localRev = "a3d6afd";
const commitMsg =
  "perf: compress en mirror covers (286MB->16MB) and lazy-load catalog/deals cover images";

const files = [
  "tools/optimize-images.mjs",
  "tools/build-all.mjs",
  ".github/workflows/gamecharts-pipeline.yml",
  "src/components/GameCatalogClient.tsx",
  "src/components/DealsTableClient.tsx",
];

const blobSha = async (p) => {
  // Blob SHAs from the local repo don't exist on GitHub (push never succeeded),
  // so upload each file's content and use the server-assigned SHA.
  const content = readFileSync(p);
  const res = await api("POST", `/repos/${REPO}/git/blobs`, {
    content: content.toString("base64"),
    encoding: "base64",
  });
  console.log("blob uploaded:", p, res.sha.slice(0, 10));
  return res.sha;
};

async function api(method, url, body) {
  const res = await fetch(API + url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "graft-deploy",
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
for (const p of files) shas.push({ path: p, mode: "100644", type: "blob", sha: await blobSha(p) });
const tree = await api("POST", `/repos/${REPO}/git/trees`, {
  base_tree: baseTree,
  tree: shas,
});
console.log("tree created:", tree.sha);

const commit = await api("POST", `/repos/${REPO}/git/commits`, {
  message: commitMsg,
  tree: tree.sha,
  parents: [remoteHead],
});
console.log("commit created:", commit.sha);

await api("PATCH", `/repos/${REPO}/git/refs/heads/master`, { sha: commit.sha });
console.log("master ref updated ->", commit.sha);
