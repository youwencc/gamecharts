// one-off: verify live new-100 chart now has full 100 entries (zh + en)
import fs from 'node:fs';
const get = async (url, n = 3) => {
  for (let i = 1; i <= n; i++) {
    try { return await fetch(url); } catch (e) {
      if (i === n) throw e;
      await new Promise(r => setTimeout(r, 1500));
    }
  }
};
for (const url of ['https://gamecharts.cc/charts/new-100', 'https://gamecharts.cc/en/charts/new-100']) {
  const r = await get(url);
  const html = await r.text();
  const links = new Set([...html.matchAll(/href="\/(?:en\/)?games\/([a-z0-9-]+)"/g)].map(m => m[1]));
  console.log(r.status, url, '| unique game links:', links.size);
}
