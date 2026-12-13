// Audit: which consensus-classic games are missing from the pool?
// Reference list = broadly agreed all-time greats (Metacritic 90+ history + IGN/GOTY consensus).
const fs = require("fs");
const games = JSON.parse(fs.readFileSync("src/data/games.json", "utf8"));
const slugs = new Set(games.map((g) => g.slug));
const titles = games.map((g) => g.titleEn.toLowerCase());
const has = (kw) => titles.some((t) => t.includes(kw));
const classics = [
  ["the witcher 3", "巫师3本体"], ["gta v", "GTA5"], ["grand theft auto v", "GTA5"],
  ["red dead redemption 2", "大镖客2"], ["breath of the wild", "旷野之息"],
  ["super mario odyssey", "马里奥奥德赛"], ["mario galaxy", "马里奥银河"],
  ["the last of us", "最后生还者"], ["god of war", "战神"], ["dark souls", "黑魂"],
  ["elden ring", "老头环"], ["sekiro", "只狼"], ["portal 2", "传送门2"],
  ["half-life", "半条命"], ["bioShock", "生化奇兵"], ["mass effect", "质量效应"],
  ["skyrim", "天际"], ["diablo", "暗黑"], ["starcraft", "星际争霸"],
  ["civilization", "文明"], ["total war", "全面战争"], ["cyberpunk", "赛博朋克"],
  ["hogwarts", "霍格沃茨"], ["hollow knight", "空洞骑士"], ["hades", "哈迪斯"],
  ["stardew", "星露谷"], ["terraria", "泰拉瑞亚"], ["minecraft", "我的世界"],
  ["doom", "毁灭战士"], ["overwatch", "守望先锋"], ["counter-strike", "CS"],
  ["dota", "DOTA"], ["league of legends", "LOL"], ["valorant", "瓦罗兰特"],
  ["monster hunter", "怪物猎人"], ["animal crossing", "动森"], ["zelda tears", "王泪"],
  ["metroid", "银河战士"], ["hades", "哈迪斯"], ["disco elysium", "极乐迪斯科"],
  ["baldur", "博德3"], ["divinity", "神界"], ["crusader kings", "王国风云"],
  ["cities skylines", "城市天际线"], ["frostpunk", "冰汽时代"], [" factorio", "异星工厂"],
  ["it takes two", "双人成行"], ["uncharted", "神秘海域"], ["bloodborne", "血源"],
  ["persona", "女神异闻录"], ["nioh", "仁王"], ["monster hunter world", "猛汉王"],
  ["apex", "APEX"], ["titanfall", "泰坦陨落"], ["gears of war", "战争机器"],
  ["forza", "极限竞速"], ["gran turismo", "GT赛车"], ["mario kart", "马车"],
  ["smash", "大乱斗"], ["skyward", "御天之剑"], ["mario wonder", "惊奇"],
  ["tlou part", "TLOU2"], ["ragnarok", "诸神黄昏"], ["horizon", "地平线"],
];
const missing = [];
for (const [kw, zh] of classics) {
  if (!has(kw.toLowerCase())) missing.push(zh + "(" + kw + ")");
}
console.log("pool:", games.length);
console.log("missing classics:", missing.length);
missing.forEach((m) => console.log("  -", m));
