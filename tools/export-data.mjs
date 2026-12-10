// Export all content tables from local PostgreSQL to src/data/*.json
// Uses drizzle select so rows match the camelCase inferSelect types exactly.
// Usage: node tools/export-data.mjs
import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  games,
  charts,
  chartEntries,
  deals,
  blogPosts,
  userReviews,
  pipelineRuns,
} from "../src/db/schema.ts";
import { writeFileSync, mkdirSync } from "node:fs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

const EXPORTS = [
  ["games", games],
  ["charts", charts],
  ["chart_entries", chartEntries],
  ["deals", deals],
  ["blog_posts", blogPosts],
  ["user_reviews", userReviews],
  ["pipeline_runs", pipelineRuns],
];

try {
  mkdirSync(new URL("../src/data/", import.meta.url), { recursive: true });
  for (const [name, table] of EXPORTS) {
    const rows = await db.select().from(table);
    writeFileSync(
      new URL(`../src/data/${name}.json`, import.meta.url),
      JSON.stringify(rows, null, 2)
    );
    console.log(`${name}: ${rows.length} rows`);
  }
  console.log("done.");
} finally {
  await pool.end();
}
