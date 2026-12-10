// Zero-dependency static file server for the Next.js "out/" export.
// Usage: node tools/serve-static.mjs [port]  (default 4300, root = ./out)
// Maps "/games/foo" -> out/games/foo.html -> out/games/foo/index.html -> 404.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";

const ROOT = join(process.cwd(), "out");
const PORT = Number(process.argv[2]) || 4300;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".map": "application/json",
};

async function resolveFile(urlPath) {
  let p = decodeURIComponent(urlPath.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const candidates = [p, p + ".html", join(p, "index.html")];
  for (const c of candidates) {
    try {
      const buf = await readFile(join(ROOT, c));
      return { buf, ext: extname(c) };
    } catch {
      // try next candidate
    }
  }
  return null;
}

createServer(async (req, res) => {
  const found = await resolveFile(req.url || "/");
  if (found) {
    res.writeHead(200, {
      "Content-Type": MIME[found.ext] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(found.buf);
  } else {
    try {
      const buf = await readFile(join(ROOT, "404.html"));
      res.writeHead(404, { "Content-Type": MIME[".html"] });
      res.end(buf);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("404 Not Found");
    }
  }
}).listen(PORT, () => {
  console.log(`Serving out/ at http://localhost:${PORT}`);
});
