// Nuclear probe: rename workflow file via a new commit, forcing GitHub to register a NEW workflow object.
import { execSync } from "node:child_process";
const out = execSync("git log --oneline -3", { encoding: "utf8" });
console.log(out);
