// Validate the YAML parses at all (node has no yaml builtin; quick check via js-yaml if present, else heuristic).
// Heuristic: count tabs (tabs are illegal in YAML indentation).
const fs = require("fs");
const raw = fs.readFileSync(".github/workflows/weekly-refresh.yml", "utf8");
const lines = raw.split("\n");
let tabLines = [];
lines.forEach((l, i) => { if (l.includes("\t")) tabLines.push(i + 1); });
console.log("total lines:", lines.length, "| lines containing tabs:", tabLines.length, tabLines.slice(0, 5));
// check indentation of workflow_dispatch block is exactly 2 spaces under on:
lines.slice(0, 20).forEach((l, i) => {
  const indent = l.match(/^ */)[0].length;
  if (l.trim()) console.log(String(i + 1).padStart(2), "indent=" + String(indent).padStart(2), JSON.stringify(l.slice(0, 40)));
});
