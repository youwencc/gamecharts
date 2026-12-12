// Diagnose live site: is lightbox deploy live, how heavy is a game page
const url = "https://gamecharts.cc/games/black-myth-wukong";
const t0 = Date.now();
const res = await fetch(url, { headers: { "accept-encoding": "identity" } });
const html = await res.text();
console.log("status", res.status, "| html-bytes", html.length, "| fetch-ms", Date.now() - t0);
console.log("cf-cache-status", res.headers.get("cf-cache-status"));
const imgs = [...html.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]);
const shots = imgs.filter((s) => s.includes("/images/screenshots/"));
const covers = imgs.filter((s) => s.includes("/images/covers/"));
console.log("img-total", imgs.length, "| screenshots", shots.length, "| covers", covers.length);
console.log("lightbox-live", html.includes("打开第"), "| old-anchor-live", html.includes('target="_blank"'));
console.log("sample-shots", JSON.stringify(shots.slice(0, 2)));
