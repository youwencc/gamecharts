// Retry dispatch with backoff after workflow file touch-commit.
import { execSync } from "node:child_process";
const attempts = [10, 25, 40];
for (const wait of attempts) {
  await new Promise((r) => setTimeout(r, wait * 1000));
  try {
    execSync('gh api -X POST repos/youwencc/gamecharts/actions/workflows/448554156/dispatches -f ref=master -F "inputs[expandCount]=300" -F "inputs[minMeta]=88" -F "inputs[maxMeta]=94"', { stdio: "pipe" });
    console.log(`DISPATCH OK (after ${wait}s)`);
    process.exit(0);
  } catch (e) {
    console.log(`attempt @${wait}s: still 422`);
  }
}
console.log("all attempts failed");
