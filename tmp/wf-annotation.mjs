// Fetch the "Invalid workflow file" annotation from a startup-failed run.
import { execSync } from "node:child_process";
const sha = process.argv[2] || "5ca148f";
const out = execSync(`gh api repos/youwencc/gamecharts/commits/${sha}/check-runs --jq ".check_runs[]"`, { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
for (const line of out.split("\n").filter((l) => l.trim())) {
  let run;
  try { run = JSON.parse(line); } catch { continue; }
  if (run.name && (run.name.includes("GitHub Actions") || run.conclusion === "failure")) {
    console.log("check:", run.name, "->", run.conclusion, "| title:", run.output?.title);
    console.log("  summary:", (run.output?.summary || "").slice(0, 600));
  }
}
