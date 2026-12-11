// One-off probe: does execSync env pass NEXT_PUBLIC_LOCALE into a next build?
import { execSync } from "node:child_process";
process.env.NEXT_PUBLIC_LOCALE = "en";
const out = execSync("npx next build", {
  env: { ...process.env, NEXT_PUBLIC_LOCALE: "en" },
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});
console.log("build ok, len:", out.length);
