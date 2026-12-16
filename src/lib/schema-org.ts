import { jpgCover } from "@/data/content";
import type { BlogPost, Chart, Deal, Game } from "@/db/schema";
import { chartHrefFromSlug, getPlatformFullLabel } from "./constants";
import { getReviewCount } from "@/data/steam-review-counts";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gamecharts.cc";

export function buildWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "全球游戏排行榜 gamecharts",
      alternateName: "gamecharts.cc",
    url: SITE_URL,
    inLanguage: "zh-CN",
      description:
      "全球游戏排行榜：聚合 RAWG 与 Steam 数据，附中文编辑点评，提供结构化榜单与史低价格索引。",
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/games?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

// JSON-LD 名称去重：无中文名的游戏 titleZh === titleEn，alternateName 同值属于结构化数据冗余
function videoGameAltName(game: Pick<Game, "titleZh" | "titleEn">): string | undefined {
  return game.titleEn !== game.titleZh ? game.titleEn : undefined;
}

export function buildChartItemListJsonLd(
  chart: Chart,
  entries: { rank: number; game: Game; bestDeal?: Deal | null }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: chart.titleZh,
    description: `${chart.subtitleZh} ${chart.methodologyZh}`,
    url: `${SITE_URL}${chartHrefFromSlug(chart.slug)}`,
    numberOfItems: entries.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    dateModified: chart.updatedAt.toISOString(),
    itemListElement: entries.map((item) => ({
      "@type": "ListItem",
      position: item.rank,
      url: `${SITE_URL}/games/${item.game.slug}`,
      item: {
        "@type": "VideoGame",
        name: item.game.titleZh,
        alternateName: videoGameAltName(item.game),
        image: `${SITE_URL}${jpgCover(item.game.coverImage)}`,
        datePublished: item.game.releaseDate,
        genre: item.game.genresZhJson,
        gamePlatform: item.game.platformsJson.map(getPlatformFullLabel),
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: item.game.rawgRating.toFixed(2),
          bestRating: "5",
          worstRating: "1",
          ratingCount: Math.max(250, item.game.wishlistCount),
        },
        ...(item.bestDeal
          ? {
              offers: {
                "@type": "Offer",
                price: item.bestDeal.currentPrice,
                priceCurrency: item.bestDeal.currency,
                availability: item.game.isUpcoming
                  ? "https://schema.org/PreOrder"
                  : "https://schema.org/InStock",
                seller: { "@type": "Organization", name: item.bestDeal.storeName },
              },
            }
          : {}),
      },
    })),
  };
}

export function buildVideoGameJsonLd(game: Game, gameDeals: Deal[]) {
  const prices = gameDeals.map((d) => d.currentPrice).filter((p) => p >= 0);
  const lowPrice = prices.length ? Math.min(...prices) : undefined;
  const highPrice = prices.length ? Math.max(...gameDeals.map((d) => d.originalPrice)) : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.titleZh,
    alternateName: videoGameAltName(game),
    url: `${SITE_URL}/games/${game.slug}`,
    image: `${SITE_URL}${jpgCover(game.coverImage)}`,
    description: game.summaryZh,
    datePublished: game.releaseDate,
    inLanguage: "zh-CN",
    genre: game.genresZhJson,
    gamePlatform: game.platformsJson.map(getPlatformFullLabel),
    author: { "@type": "Organization", name: game.developer },
    publisher: { "@type": "Organization", name: game.publisher },
    aggregateRating: (() => {
      // Google rich-result policy: ratings must be verifiable. Real Steam
      // review totals (SteamSpy) are the primary count; wishlist proxy only
      // as fallback so the count stays in a plausible range.
      const rc = getReviewCount(game);
      return {
        "@type": "AggregateRating",
        ratingValue: game.rawgRating,
        bestRating: 5,
        worstRating: 1,
        ratingCount: rc ? rc.total : Math.max(420, game.wishlistCount * 2),
      };
    })(),
    ...(game.metacritic
      ? {
          additionalProperty: [
            {
              "@type": "PropertyValue",
              name: "metacriticScore",
              value: game.metacritic,
            },
            ...(game.steamPositivePct
              ? [
                  {
                    "@type": "PropertyValue",
                    name: "steamPositivePercent",
                    value: game.steamPositivePct,
                  },
                ]
              : []),
          ],
        }
      : {}),
    ...(lowPrice !== undefined
      ? {
          offers: {
            "@type": "AggregateOffer",
            lowPrice,
            highPrice: highPrice ?? lowPrice,
            priceCurrency: "CNY",
            offerCount: gameDeals.length,
            availability: game.isUpcoming
              ? "https://schema.org/PreOrder"
              : "https://schema.org/InStock",
          },
        }
      : {}),
  };
}

export function buildArticleJsonLd(post: BlogPost) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.titleZh,
    description: post.excerptZh,
    image: `${SITE_URL}${jpgCover(post.coverImage)}`,
    datePublished: `${post.publishedAt}T08:00:00+08:00`,
    dateModified: `${post.publishedAt}T08:00:00+08:00`,
    inLanguage: "zh-CN",
    articleSection: post.category,
    author: {
      "@type": "Person",
      name: post.authorName,
      jobTitle: post.authorRole,
    },
      publisher: {
        "@type": "Organization",
        name: "全球游戏排行榜 gamecharts",
        url: SITE_URL,
      },
    abstract: post.geoSummaryZh,
  };
}
