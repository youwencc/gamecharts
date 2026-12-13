// Tree-graft merge: rebuild 5 tree levels (slug/games/app/src/root) from remote
// base 0161a87, splicing in 3 local blobs, without any blob fetch or CRLF mangling.
import { spawnSync } from "node:child_process";

const run = (args, input) => {
  const r = spawnSync("git", ["-c", "remote.origin.promisor=false", ...args], { input, maxBuffer: 1 << 28, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${r.stderr}`);
  return r.stdout;
};
// Replace one ls-tree entry (matched by old OID) with a new OID, keep name intact.
const splice = (treeText, oldOid, newOid) => {
  const lines = treeText.split("\n").filter(Boolean);
  const out = lines.map((l) =>
    l.includes(` ${oldOid}\t`) ? l.replace(` ${oldOid}\t`, ` ${newOid}\t`) : l
  );
  if (out.length !== lines.length) throw new Error(`entry ${oldOid} not replaced`);
  return out.join("\n") + "\n";
};

const PAGE = "29107946c35b8e738de5f995ccb73fb3bceeaf61";
const CSS = "8f430cd5a176a3c5088aaf2eb678d1e022a406b5";
const TSX = "b6afcfe7ae631c5413321771d50446b0bdef8dc7";
const R = "0161a87"; // remote tip (weekly RAWG refresh)

const oldPage = run(["rev-parse", `${R}:src/app/games/[slug]/page.tsx`]).trim();
const oldSlug = run(["rev-parse", `${R}:src/app/games/[slug]`]).trim();
const oldGames = run(["rev-parse", `${R}:src/app/games`]).trim();
const oldCss = run(["rev-parse", `${R}:src/app/globals.css`]).trim();
const oldApp = run(["rev-parse", `${R}:src/app`]).trim();
const oldSrc = run(["rev-parse", `${R}:src`]).trim();
const oldComponents = run(["rev-parse", `${R}:src/components`]).trim();

const mk = (t) => run(["mktree"], t).trim(); // mktree accepts LF-separated entries
const slugNew = mk(splice(run(["ls-tree", oldSlug]), oldPage, PAGE));
const gamesNew = mk(splice(run(["ls-tree", oldGames]), oldSlug, slugNew));
const appNew = mk(
  splice(splice(run(["ls-tree", oldApp]), oldCss, CSS), oldGames, gamesNew)
);
const componentsNew = mk(
  run(["ls-tree", oldComponents]) + `100644 blob ${TSX}\tScreenshotLightbox.tsx\n`
);
const srcNew = mk(
  splice(splice(run(["ls-tree", oldSrc]), oldApp, appNew), oldComponents, componentsNew)
);
const rootNew = mk(splice(run(["ls-tree", `${R}^{tree}`]), oldSrc, srcNew));

const corrupt = run(["rev-parse", "master"]).trim(); // dbba6d4 (CRLF-mangled), to be replaced
const merge = run(
  ["commit-tree", rootNew, "-p", "2963fee", "-p", R,
   "-m", "Merge remote master (weekly RAWG refresh) with lightbox feature; games.json identical on both sides, tree-graft merge without blob fetch"]
).trim();
run(["update-ref", "refs/heads/master", merge, corrupt]);
console.log("rootNew=" + rootNew);
console.log("MERGED=" + merge);
