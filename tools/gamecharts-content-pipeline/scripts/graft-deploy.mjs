// Graft selected files onto remote master via GitHub API (local and remote
// histories are unrelated; plain git push is always rejected). Optionally
// dispatch the site pipeline afterwards.
//
// Usage (run from repo root):
//   node tools/gamecharts-content-pipeline/scripts/graft-deploy.mjs \
//     --files tmp/games-merged.json:src/data/games.json,tmp/specs.json:src/data/game-specs.json \
//     [--message "commit message"] [--expandCount=0] [--dispatch=false]
//
// --files   pairs "localPath:repoPath", comma separated. Only graft files that
//           ARE the task output — never bulk-copy local src/data (it is usually
//           a stale working copy; a stale games.json once truncated 603->519).
// --message commit message (default "chore(data): graft update")
// --expandCount  pipeline dispatch input (0 = skip expansion)
// --dispatch=false   commit only, do not trigger the pipeline
//
// Safety rails: fresh remote HEAD every run (CI moves it; cached sha -> 422);
// empty 204 responses (dispatch) are success, json() on them throws.
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const getArg = (name, def = "") => {
  const eq = process.argv.find((x) => x.startsWith(`--${name}=`));
  if (eq) return eq.split("=").slice(1).join("=");
  // also accept "--name value" (space form, as used in SKILL.md examples)
  const i = process.argv.indexOf(`--${name}`);
  if (i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) {
    return process.argv[i + 1];
  }
  return def;
};
const pairsArg = getArg("files");
if (!pairsArg) {
  console.error("no --files given; nothing to graft");
  process.exit(1);
}
const pairs = pairsArg.split(",").map((p) => {
  const [local, repo] = p.split(":");
  return { local, repo };
});
const MESSAGE = getArg("message", "chore(data): graft update");
const EXPAND = getArg("expandCount", "0");
const DISPATCH = getArg("dispatch", "true") !== "false";
const DRY = process.argv.includes("--dry-run");
const REPO = "youwencc/gamecharts";
const API = "https://api.github.com";
const token = execSync("gh auth token").toString().trim();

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
  if (res.status === 204) return {}; // dispatch returns empty body — success
  const json = await res.json();
  if (!res.ok) {
    console.error("API FAIL", method, url, res.status, JSON.stringify(json).slice(0, 400));
    process.exit(1);
  }
  return json;
}

(async () => {
  // 1. Fresh remote HEAD every time.
  const ref = await api("GET", `/repos/${REPO}/git/ref/heads/master`);
  const parentSha = ref.object.sha;
  const headCommit = await api("GET", `/repos/${REPO}/git/commits/${parentSha}`);
  const baseTree = headCommit.tree.sha;
  console.log("remote HEAD:", parentSha, "| tree:", baseTree);

  if (DRY) {
    console.log(`dry-run: would graft ${pairs.length} file(s), message="${MESSAGE}", dispatch=${DISPATCH}, expandCount=${EXPAND}`);
    for (const { local, repo } of pairs) console.log("  ", local, "->", repo);
    process.exit(0);
  }

  // 2. Upload blobs for the requested pairs.
  const shas = [];
  for (const { local, repo } of pairs) {
    const content = readFileSync(local);
    const blob = await api("POST", `/repos/${REPO}/git/blobs`, {
      content: content.toString("base64"),
      encoding: "base64",
    });
    console.log("blob uploaded:", repo, "(", content.length, "bytes )", blob.sha.slice(0, 10));
    shas.push({ path: repo, mode: "100644", type: "blob", sha: blob.sha });
  }

  const tree = await api("POST", `/repos/${REPO}/git/trees`, { base_tree: baseTree, tree: shas });
  console.log("tree created:", tree.sha);

  const commit = await api("POST", `/repos/${REPO}/git/commits`, {
    message: MESSAGE,
    tree: tree.sha,
    parents: [parentSha],
  });
  console.log("commit created:", commit.sha);

  await api("PATCH", `/repos/${REPO}/git/refs/heads/master`, { sha: commit.sha });
  console.log("master ref updated ->", commit.sha);

  // 3. Optional pipeline dispatch.
  if (DISPATCH) {
    await api("POST", `/repos/${REPO}/actions/workflows/gamecharts-pipeline.yml/dispatches`, {
      ref: "master",
      inputs: { expandCount: EXPAND },
    });
    console.log("pipeline dispatched (expandCount=" + EXPAND + ")");
  }
})().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});
