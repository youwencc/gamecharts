// Trigger workflow_dispatch via API with empty inputs (defaults) as a probe.
const { execSync } = require("child_process");
try {
  execSync('gh api -X POST repos/youwencc/gamecharts/actions/workflows/448554156/dispatches -f ref=master -F "inputs[expandCount]=300" -F "inputs[minMeta]=88" -F "inputs[maxMeta]=94"', { stdio: "pipe", encoding: "utf8" });
  console.log("dispatch OK");
} catch (e) {
  console.log("dispatch FAILED:", String(e.stderr || e.message).slice(0, 300));
}
