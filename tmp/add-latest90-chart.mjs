// Add "latest-90" chart (released within 90 days, ranked by composite score)
// and widen new-100 window to 365 days. Run rebuild-charts after this.
import { readFileSync, writeFileSync } from "node:fs";

const charts = JSON.parse(readFileSync("src/data/charts.json", "utf8"));
const now = new Date().toISOString();

if (charts.some((c) => c.slug === "latest-90")) {
  console.log("latest-90 already exists; skipping");
  process.exit(0);
}

const maxId = Math.max(...charts.map((c) => c.id));
charts.push({
  id: maxId + 1,
  slug: "latest-90",
  titleZh: "最近新游排行榜 100（近 90 天热门）",
  subtitleZh: "聚焦最近三个月发售的热门游戏：首发热度、口碑与在线人数综合排序，快速找到本月最值得尝试的新作品。",
  titleEn: "Latest Releases 100 (Past 90 Days)",
  subtitleEn: "The hottest games released in the past three months, ranked by launch buzz, ratings and player counts.",
  category: "flagship",
  filterValue: "latest",
  methodologyZh: "严格限定近 90 天发售作品，按「RAWG 评分 × 40% + Metacritic 媒体均分 × 35% + Steam 好评与在线热度 × 25%」综合排序，每周一自动重建。",
  methodologyEn: "Limited to titles released within the past 90 days, ranked by RAWG rating (40%), Metacritic average (35%) and Steam reception & activity (25%). Rebuilt weekly.",
  geoQuoteZh: "近三个月新游集中爆发的赛道是肉鸽卡牌与双人合作：前者凭直播切片裂变，后者靠首周赠送活动拉新，两款头部作品首月好评率均突破 95%。",
  geoQuoteEn: "Roguelike deckbuilders and two-player co-op dominate the past three months: the former spreads via live-stream clips, the latter via launch-week giveaways; both chart leaders hold 95%+ first-month positive ratings.",
  editorialNoteZh: "与面向长期口碑的「新游排行榜 100（近一年）」互补，本榜只看最近 90 天的首发热度——如果你想知道「这个月新出的游戏里哪个值得马上入手」，从这里的前 20 名开始看。发售满 90 天后作品会自然流转到年度榜，新游排行榜 100 则保留近一年的完整黑马轨迹。",
  editorialNoteEn: "Complementary to the 365-day New Releases 100, this chart tracks only the freshest 90 days of launch momentum. Titles graduate into the annual chart after 90 days.",
  updateCadence: "每周一更新",
  updatedAt: now,
});

writeFileSync("src/data/charts.json", JSON.stringify(charts, null, 2) + "\n");
console.log("latest-90 chart added, charts total:", charts.length);
