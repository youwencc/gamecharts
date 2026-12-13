// Poll a GitHub Actions workflow run until it completes.
// Usage: node tools/gamecharts-content-pipeline/scripts/poll-run.mjs <runId> [intervalSec]
// Exit codes: 0 success, 2 completed-but-failed/cancelled, 3 timed out.
// NOTE: run ids must come from GET /actions/runs JSON — gh run list --template
// prints numbers in scientific notation (4.906163126e+10) and silently drops
// trailing digits; a truncated id 404s forever.
const { execSync } = require("node:child_process");
const runId = process.argv[2];
if (!runId) {
  console.error("usage: node poll-run.mjs <runId> [intervalSec]");
  process.exit(1);
}
const interval = Number(process.argv[3] || 60);
const maxMinutes = 100;
const maxTries = Math.ceil((maxMinutes * 60 * 1000) / (interval * 1000));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  for (let i = 0; i < maxTries; i++) {
    const raw = execSync(
      `gh api repos/youwencc/gamecharts/actions/runs/${runId} --jq ".status + \\" \\" + (.conclusion // \\"-\\")"`,
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    ).trim();
    console.log(`[${new Date().toISOString().slice(11, 19)}] ${raw}`);
    if (raw.startsWith("completed")) process.exit(raw.includes("success") ? 0 : 2);
    await sleep(interval * 1000);
  }
  process.exit(3);
})();
