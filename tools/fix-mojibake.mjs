// Repair files mojibake'd by a PowerShell pass that read UTF-8 as ANSI/GBK
// and wrote them back as UTF-8. Roundtrip: text -> GBK bytes -> UTF-8 decode.
// Also strips any UTF-8 BOM. Usage: node tools/fix-mojibake.mjs <file>...
import iconv from "iconv-lite";
import { readFileSync, writeFileSync } from "node:fs";

const SUSPECT = "鎴銆鍚鍕娈鑾鍘鍙鐜鏂锛鍒鐨勪竴瑙ｅ喅鏄彧浣";
const BOM = Buffer.from([0xef, 0xbb, 0xbf]);

for (const file of process.argv.slice(2)) {
  const raw = readFileSync(file);
  let buf = raw;
  if (buf.subarray(0, 3).equals(BOM)) buf = buf.subarray(3);
  const text = buf.toString("utf8");
  if (![...SUSPECT].some((ch) => text.includes(ch))) {
    console.log("skip (clean):", file);
    continue;
  }
  const bytes = iconv.encode(text, "gbk");
  const restored = bytes.toString("utf8");
  const fixed = restored.replace(/^\uFEFF/, "");
  writeFileSync(file, fixed, "utf8");
  const stillBad = [...SUSPECT].some((ch) => fixed.includes(ch));
  console.log(stillBad ? "PARTIAL:" : "fixed:", file, `(${raw.length} -> ${Buffer.byteLength(fixed)} bytes)`);
}
