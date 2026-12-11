// Audit spec coverage + price coverage quickly.
import { readFileSync } from "node:fs";
const s = readFileSync("src/data/game-specs.ts", "utf8");
const slugs = [...s.matchAll(/slug: "([^"]+)"/g)].map((m) => m[1]);
console.log("spec entries:", slugs.length);
const games = JSON.parse(readFileSync("src/data/games.json", "utf8"));
const withSpec = new Set(slugs);
const missing = games.filter((g) => !withSpec.has(g.slug));
console.log("games without specs:", missing.length, "of", games.length);
const deals = JSON.parse(readFileSync("src/data/deals.json", "utf8"));
const withDeal = new Set(deals.map((d) => d.gameId));
console.log("games without deals:", games.filter((g) => !withDeal.has(g.id)).length);
