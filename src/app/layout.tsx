import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, JetBrains_Mono, Noto_Sans_SC } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AppProvider } from "@/components/AppProvider";
import { getServerLocale } from "@/lib/i18n-server";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansSc = Noto_Sans_SC({
  subsets: ["latin"],
  variable: "--font-noto-sc",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

function rootMetadata(): Metadata {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://gamecharts.cc"),
    icons: {
      icon: [
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      ],
      apple: "/apple-touch-icon.png",
    },
    title: {
      default: isEn
        ? "Global Game Charts_Discover Best-Selling Games_Reviews & Screenshots - gamecharts"
        : "全球游戏排行榜_发现畅销好游戏_口碑评测与实况截图 - gamecharts",
      template: "%s | gamecharts",
    },
    description: isEn
      ? "gamecharts recalculates global game charts weekly, tracking 1000+ PC/console games with critic scores, player reviews, gameplay screenshots and all-time lows from 6 stores — helping you discover the world's best-selling games."
      : "每周重算全球游戏口碑榜单，收录上千款 PC/主机游戏的媒体评分、玩家评价、实况截图与 6 家商店史低价格，帮你发现世界畅销好游戏。",
    keywords: isEn
      ? [
          "game rankings",
          "top 100 games",
          "new game releases",
          "steam price tracker",
          "metacritic chart",
          "game comparison",
          "gamecharts",
        ]
      : [
          "全球游戏排行榜",
          "Top 100 游戏",
          "新游排行榜",
          "2026 新游推荐",
          "Steam 史低",
          "今日史低",
          "Steam 在线人数",
          "游戏评分聚合",
          "游戏对比",
          "gamecharts",
        ],
    openGraph: {
      type: "website",
      locale: isEn ? "en_US" : "zh_CN",
      siteName: "gamecharts.cc",
      title: isEn
        ? "Global Game Charts_Discover Best-Selling Games_Reviews & Screenshots | gamecharts"
        : "全球游戏排行榜_发现畅销好游戏_口碑评测与实况截图 | gamecharts",
      description: isEn
        ? "Weekly-refreshed global game charts: critic scores, player reviews, screenshots and all-time lows from 6 stores."
        : "每周重算全球游戏口碑榜单：媒体评分、玩家评价、实况截图与 6 家商店史低价格。",
    },
    // Non-standard meta tags (name + arbitrary attribute) go through `other`.
    // Impact.com affiliate verification requires value=, not content=.
    other: {
        "impact-site-verification": "6c325268-1a71-4d64-b155-434cffa7c33e",
        "baidu-site-verification": "codeva-hNdoZnLLnF",
        "google-adsense-account": "ca-pub-1680711339813464",
      },
  };
}

export const metadata: Metadata = rootMetadata();

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getServerLocale();
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://gamecharts.cc";

  return (
    <html
      lang={locale === "en" ? "en" : "zh-CN"}
      className={`${inter.variable} ${notoSansSc.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* Impact.com affiliate site verification tag is injected via
            metadata.other below (non-standard value attribute). */}
      </head>
      <body className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans antialiased flex flex-col selection:bg-indigo-100 selection:text-indigo-900">
        <AppProvider initialLocale={locale}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </AppProvider>
      </body>
    </html>
  );
}
