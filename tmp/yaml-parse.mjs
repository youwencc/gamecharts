// Parse the workflow YAML with a real parser to find GitHub's parse error.
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let yaml = null;
for (const mod of ["yaml", "js-yaml"]) {
  try {
    const p = require.resolve(mod, { paths: [process.cwd() + "/node_modules", process.cwd()] });
    yaml = require(p);
    console.log("parser:", mod);
    break;
  } catch {}
}
if (!yaml) {
  console.log("no yaml parser in node_modules");
  process.exit(1);
}
const raw = readFileSync(".github/workflows/gamecharts-pipeline.yml", "utf8");
try {
  const doc = yaml.parse ? yaml.parse(raw) : yaml.load(raw);
  const on = doc && (doc.on ?? doc.true);
  console.log("PARSE OK");
  console.log("top keys:", Object.keys(doc));
  console.log("on triggers:", on && typeof on === "object" ? Object.keys(on) : on);
} catch (e) {
  console.log("PARSE ERROR:", e.message);
  if (e.line !== undefined) console.log("at line:", e.line?.line ?? e.line, "col:", e.line?.col ?? e.col);
}
