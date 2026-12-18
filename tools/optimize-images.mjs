// Post-build image optimizer: compresses covers/screenshots inside out/ with sharp.
// - covers  : max width 640px  (cards render ~160-340px wide, keeps 2x DPR headroom)
// - shots   : max width 1280px (lightbox full view; thumbnails reuse same file)
// - skips files already under budget; only writes when meaningfully smaller
// - never touches public/ originals: git source stays untouched, output shrinks
// Wired into tools/build-all.mjs (runs on CI + local before wrangler deploy).
import { readdirSync, statSync, existsSync, writeFileSync, readFileSync, renameSync, copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const sharp = (await import("sharp")).default;

const OUT = join(process.cwd(), "out");
if (!existsSync(OUT)) {
  console.error("optimize-images: out/ missing, skip");
  process.exit(0);
}

const SPECS = [
  { dir: join(OUT, "images", "covers"), maxW: 640, quality: 72, skipUnder: 60 * 1024 },
  { dir: join(OUT, "images", "screenshots"), maxW: 1280, quality: 78, skipUnder: 120 * 1024 },
  // en mirror: NOT compressed again — after the zh pass below, every
  // out/images file is copied to out/en/images (same bytes, no sharp run).
];

const walk = (dir) => {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true }))
    e.isDirectory() ? out.push(...walk(join(dir, e.name))) : out.push(join(dir, e.name));
  return out;
};

const mb = (n) => (n / 1048576).toFixed(1) + "MB";
let totalBefore = 0;
let totalAfter = 0;
let webpWritten = 0;
let webpBytes = 0;

// Small batches avoid libvips thread/file-handle storms on 500+ files
const BATCH = 16;

const compressOne = async (f, maxW, quality, skipUnder) => {
  const before = statSync(f).size;
  if (before <= skipUnder) {
    // Already small enough — still emit the webp twin so the site can serve
    // one uniform format (jpg stays for og:image / crawlers / fallback).
    if (!/\.png$/i.test(f)) {
      const webpPath = f.replace(/\.(jpe?g)$/i, ".webp");
      if (!existsSync(webpPath)) {
        try {
          const buf = await sharp(readFileSync(f))
            .webp({ quality: Math.max(60, quality - 4) })
            .toBuffer();
          writeFileSync(webpPath, buf);
          webpWritten++;
          webpBytes += buf.length;
        } catch {
          /* keep going: twin is best-effort */
        }
      }
    }
    return { before, after: before, state: "skip" };
  }
  try {
    // Read fully into memory once: libvips stream decoding re-opens the file,
    // which collides with AV/snapshot scanners on freshly written images.
    const raw = readFileSync(f);
    const meta = await sharp(raw).metadata();
    const resized = sharp(raw).resize({ width: maxW, withoutEnlargement: true });
    const buf = await resized
      .jpeg({ quality, mozjpeg: true, chromaSubsampling: "4:2:0" })
      .toBuffer();
    // Write only when clearly smaller, or when the image is oversized
    if (buf.length < before * 0.9 || meta.width > maxW) {
      const tmp = f + ".opt";
      writeFileSync(tmp, buf);
      renameSync(tmp, f); // atomic replace, never a half-written jpg
      // WebP twin for the site pages (src/lib/data mapping prefers .webp);
      // the .jpg stays for og:image / JSON-LD / crawler fallbacks.
      if (!/\.png$/i.test(f)) {
        const webpBuf = await sharp(raw)
          .resize({ width: maxW, withoutEnlargement: true })
          .webp({ quality: Math.max(60, quality - 4) })
          .toBuffer();
        if (webpBuf.length < before) {
          writeFileSync(f.replace(/\.(jpe?g)$/i, ".webp"), webpBuf);
          webpWritten++;
          webpBytes += webpBuf.length;
        }
      }
      return { before, after: buf.length, state: "ok" };
    }
    return { before, after: before, state: "skip" };
  } catch (err) {
    console.error("optimize-images fail:", f, err.message);
    return { before, after: before, state: "fail" };
  }
};

for (const { dir, maxW, quality, skipUnder } of SPECS) {
  const files = walk(dir).filter((f) => /\.(jpe?g|png)$/i.test(f));
  let dirBefore = 0;
  let dirAfter = 0;
  let changed = 0;
  let skipped = 0;
  let failed = 0;
  for (let i = 0; i < files.length; i += BATCH) {
    const results = await Promise.all(
      files.slice(i, i + BATCH).map((f) => compressOne(f, maxW, quality, skipUnder))
    );
    for (const r of results) {
      dirBefore += r.before;
      dirAfter += r.after;
      if (r.state === "ok") changed++;
      else if (r.state === "skip") skipped++;
      else failed++;
    }
  }
  console.log(
    `${dir.includes("covers") ? "covers" : "shots"}: ${files.length} files, ` +
      `${mb(dirBefore)} -> ${mb(dirAfter)} (changed ${changed}, skipped ${skipped}, failed ${failed})`
  );
  totalBefore += dirBefore;
  totalAfter += dirAfter;
}

const pct = totalBefore ? Math.round((1 - totalAfter / totalBefore) * 100) : 0;
console.log(`optimize-images TOTAL: ${mb(totalBefore)} -> ${mb(totalAfter)} (-${pct}%)`);
console.log(
  `webp twins: ${webpWritten} files, ${mb(webpBytes)} total`
);

// Mirror the compressed zh images into the en build instead of re-running
// sharp over the same bytes. jpg + webp twins are copied; en build pages
// reference the same basenames so nothing else changes.
const EN_IMG = join(OUT, "en", "images");
if (existsSync(join(OUT, "en"))) {
  let copied = 0;
  for (const name of ["covers", "screenshots"]) {
    const srcDir = join(OUT, "images", name);
    const dstDir = join(EN_IMG, name);
    if (!existsSync(srcDir)) continue;
    mkdirSync(dstDir, { recursive: true });
    for (const f of walk(srcDir)) {
      copyFileSync(f, join(dstDir, f.slice(srcDir.length + 1)));
      copied++;
    }
  }
  console.log(`en mirror: ${copied} images copied from zh (no second compression)`);
}
if (totalAfter === 0 && totalBefore === 0) process.exit(0);

