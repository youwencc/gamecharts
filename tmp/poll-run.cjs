// Poll workflow run status every 30s until completed (max ~25min).
const { execSync } = require("node:child_process");
const runId = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  for (let i = 0; i < 50; i++) {
    const raw = execSync(
      `gh api repos/youwencc/gamecharts/actions/runs/${runId} --jq ".status + \\" \\" + (.conclusion // \\"-\\")"`,
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    ).trim();
    console.log(`[${new Date().toISOString().slice(11, 19)}] ${raw}`);
    if (raw.startsWith("completed")) process.exit(raw.includes("success") ? 0 : 2);
    await sleep(30000);
  }
  process.exit(3);
})();
