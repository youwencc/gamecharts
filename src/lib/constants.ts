export const GENRES = [
  { slug: "rpg", label: "角色扮演 RPG", short: "RPG" },
  { slug: "action", label: "动作冒险", short: "动作" },
  { slug: "indie", label: "独立精品", short: "独立" },
  { slug: "open-world", label: "开放世界", short: "开放世界" },
  { slug: "strategy", label: "策略战棋", short: "策略" },
  { slug: "simulation", label: "模拟经营", short: "模拟" },
  { slug: "roguelike", label: "肉鸽 Roguelike", short: "Roguelike" },
  { slug: "shooter", label: "射击战术", short: "射击" },
  { slug: "adventure", label: "叙事冒险", short: "冒险" },
  { slug: "racing", label: "竞速驾驶", short: "竞速" },
] as const;

export const PLATFORMS = [
  { slug: "pc", label: "PC (Steam/Epic)", short: "PC" },
  { slug: "playstation", label: "PlayStation 5", short: "PS5" },
  { slug: "xbox", label: "Xbox Series X|S", short: "Xbox" },
  { slug: "switch", label: "Nintendo Switch 2", short: "Switch" },
] as const;

export const STORES = [
  {
    slug: "steam",
    name: "Steam",
    badgeClass: "bg-slate-900 text-white",
    desc: "官方国区低价与季促主力，支持 2 小时内无理由退款。",
    drm: "Steam 官方直充/直购",
  },
  {
    slug: "fanatical",
    name: "Fanatical",
    badgeClass: "bg-orange-600 text-white",
    desc: "英国老牌正版授权 Key 站，常见慈善包与首发 85 折优惠。",
    drm: "正版 Steam 激活码",
  },
  {
    slug: "cdkeys",
    name: "CDKeys",
    badgeClass: "bg-indigo-600 text-white",
    desc: "热门大作与主机点卡高频史低，下单前注意核对激活区服。",
    drm: "多区服数字激活码",
  },
  {
    slug: "humble",
    name: "Humble Bundle",
    badgeClass: "bg-rose-700 text-white",
    desc: "月包 Humble Choice 性价比极高，部分收益捐赠慈善机构。",
    drm: "正版 Steam / 慈善月包",
  },
  {
    slug: "gmg",
    name: "Green Man Gaming",
    badgeClass: "bg-emerald-700 text-white",
    desc: "发行商直连授权商，XP 会员常见额外折上折与预购优惠。",
    drm: "发行商直供 Key",
  },
  {
    slug: "epic",
    name: "Epic Games",
    badgeClass: "bg-zinc-800 text-white",
    desc: "定期返现与大促满减，独占 PC 作品与免费周免活动中心。",
    drm: "Epic 账号直购",
  },
] as const;

export const YEARS = [2026, 2025, 2024] as const;

export const BLOG_CATEGORIES = ["全部", "年度盘点", "榜单解读", "对比评测"] as const;

export const DATA_SNAPSHOT_DATE = "2026-12-10";

export function formatCcu(value: number): string {
  if (!value || value <= 0) return "—";
  if (value >= 10000) {
    return `${(value / 10000).toFixed(1)}万`;
  }
  return value.toLocaleString("zh-CN");
}

export function formatCcuExact(value: number): string {
  if (!value || value <= 0) return "未开服/主机";
  return value.toLocaleString("zh-CN");
}

export function formatPrice(price: number | null | undefined): string {
  if (price === null || price === undefined) return "待定";
  if (price <= 0) return "免费游玩";
  return `¥${price}`;
}

export function formatGrowth(rate: number): string {
  if (!rate) return "0%";
  const prefix = rate > 0 ? "+" : "";
  return `${prefix}${rate.toFixed(0)}%`;
}

export function getGenreLabel(slug: string): string {
  const found = GENRES.find((g) => g.slug === slug);
  return found ? found.short : slug;
}

export function getGenreFullLabel(slug: string): string {
  const found = GENRES.find((g) => g.slug === slug);
  return found ? found.label : slug;
}

export function getPlatformLabel(slug: string): string {
  const found = PLATFORMS.find((p) => p.slug === slug);
  return found ? found.short : slug.toUpperCase();
}

export function getPlatformFullLabel(slug: string): string {
  const found = PLATFORMS.find((p) => p.slug === slug);
  return found ? found.label : slug;
}

export function getStoreInfo(slug: string) {
  return (
    STORES.find((s) => s.slug === slug) ?? {
      slug,
      name: slug,
      badgeClass: "bg-slate-700 text-white",
      desc: "授权数字游戏零售商",
      drm: "数字版",
    }
  );
}

// Store search page (fallback when a deal row has no real store URL)
export function storeSearchUrl(slug: string, title: string): string {
  const q = encodeURIComponent(title);
  switch (slug) {
    case "steam":
      return `https://store.steampowered.com/search/?term=${q}`;
    case "epic":
      return `https://store.epicgames.com/zh-CN/search?q=${q}`;
    case "gmg":
      return `https://www.greenmangaming.com/search?query=${q}`;
    case "cdkeys":
      return `https://www.cdkeys.com/search?q=${q}`;
    case "humble":
      return `https://www.humblebundle.com/store/search?sort=bestselling&search=${q}`;
    case "fanatical":
      return `https://www.fanatical.com/en/search?search=${q}`;
    default:
      return `https://www.google.com/search?q=${q}`;
  }
}

// Official first-party store deep links, derived from game platforms — real URLs,
// no fabricated data. Used by the game detail "official stores" block.
export function officialStoreLinks(
  platformsJson: string | string[],
  titleEn: string
): Array<{ name: string; url: string; badgeClass: string }> {
  const q = encodeURIComponent(titleEn);
  const out: Array<{ name: string; url: string; badgeClass: string }> = [];
  try {
    const plats: string[] = typeof platformsJson === "string" ? JSON.parse(platformsJson || "[]") : platformsJson;
    for (const p of plats) {
      if (p.includes("pc")) out.push({ name: "Steam", url: `https://store.steampowered.com/search/?term=${q}`, badgeClass: "bg-slate-900 text-white" });
      else if (p.includes("playstation")) out.push({ name: "PlayStation Store", url: `https://store.playstation.com/zh-hans-cn/search/${q}`, badgeClass: "bg-blue-600 text-white" });
      else if (p.includes("xbox")) out.push({ name: "Xbox Store", url: `https://www.xbox.com/zh-CN/games/all-games?q=${q}`, badgeClass: "bg-green-600 text-white" });
      else if (p.includes("switch") || p.includes("nintendo")) out.push({ name: "任天堂 eShop", url: `https://store-jp.nintendo.com/list/software/?q=${q}`, badgeClass: "bg-red-600 text-white" });
    }
  } catch {
    /* ignore malformed platforms */
  }
  if (out.length === 0) out.push({ name: "Steam", url: `https://store.steampowered.com/search/?term=${q}`, badgeClass: "bg-slate-900 text-white" });
  return out.slice(0, 4);
}

export function chartHrefFromSlug(slug: string): string {
  if (slug.startsWith("genre-")) {
    return `/charts/genre/${slug.slice(6)}`;
  }
  if (slug.startsWith("platform-")) {
    return `/charts/platform/${slug.slice(9)}`;
  }
  return `/charts/${slug}`;
}

export function getScoreBadgeClasses(metacritic: number): string {
  if (metacritic >= 90) {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200";
  }
  if (metacritic >= 80) {
    return "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200";
  }
  if (metacritic >= 70) {
    return "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200";
  }
  return "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200";
}

export function daysUntilRelease(releaseDate: string): number {
  const ref = new Date(`${DATA_SNAPSHOT_DATE}T00:00:00Z`).getTime();
  const target = new Date(`${releaseDate}T00:00:00Z`).getTime();
  return Math.ceil((target - ref) / (1000 * 60 * 60 * 24));
}

export function formatReleaseBadge(releaseDate: string, isUpcoming: boolean, isNewRelease: boolean): string {
  if (isUpcoming) {
    const diff = daysUntilRelease(releaseDate);
    if (diff > 0 && diff <= 365) return `${diff} 天后发售`;
    return `${releaseDate.slice(0, 7)} 预计`;
  }
  if (isNewRelease) {
    const diff = Math.abs(daysUntilRelease(releaseDate));
    if (diff <= 7) return "本周新发";
    if (diff <= 30) return `发售 ${diff} 天`;
    return `${Math.round(diff / 7)} 周前`;
  }
  return releaseDate;
}

export const RADAR_LABELS: { key: "gameplay" | "visuals" | "story" | "replayability" | "audio" | "value"; label: string }[] = [
  { key: "gameplay", label: "玩法手感" },
  { key: "visuals", label: "美术画面" },
  { key: "story", label: "叙事世界观" },
  { key: "replayability", label: "耐玩度" },
  { key: "audio", label: "音乐音效" },
  { key: "value", label: "性价比" },
];
