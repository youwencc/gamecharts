// Get startup_failure / invalid workflow annotation via run attempts API for the 0s-failure runs.
import { execSync } from "node:child_process";
for (const id of [48624982319, 48624502623, 48624324330]) {
  try {
    const out = execSync(`gh api repos/youwencc/gamecharts/actions/runs/${id}/attempts/1 --jq "{conclusion, run_started_at}"`, { encoding: "utf8" });
    console.log(id, out.trim().slice(0, 120));
  } catch (e) { console.log(id, "err", String(e.stderr).slice(0, 80)); }
}
// and list annotation via check-annotations of the jobs (startup failures appear as annotations)
const jobs = execSync("gh api repos/youwencc/gamecharts/actions/runs/48624982319/jobs --jq \".jobs[] | {id, name, conclusion}\"", { encoding: "utf8" });
console.log("jobs of 48624982319:", jobs.trim().slice(0, 300));
