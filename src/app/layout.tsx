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
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansSc = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sc",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
        ? "Global Game Charts gamecharts — Top 100 · New Releases · Price Tracker"
        : "全球游戏排行榜 gamecharts — Top 100 · 新游100 · 今日史低比价",
      template: "%s | gamecharts",
    },
    description: isEn
      ? "English-language global game rankings and all-time-low price tracker: Global Top 100, New Releases 100, Steam live chart, daily multi-store price comparison and game comparison tools."
      : "聚合 RAWG、Metacritic 与 Steam 数据的全球游戏排行榜，附中文编辑点评与史低比价。涵盖全球 Top 100、近 90 天新游榜、Steam 在线榜、多商店今日史低与游戏对比工具。",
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
        ? "Global Game Charts gamecharts — Top 100 · New Releases · Price Tracker"
        : "全球游戏排行榜 gamecharts — Top 100 · 新游100 · 今日史低比价",
      description: isEn
        ? "English-language global game rankings and all-time-low price tracker."
        : "全球中文游戏排行榜与史低价格索引：Top 100 · 新游100 · 今日史低比价。",
    },
    // Non-standard meta tags (name + arbitrary attribute) go through `other`.
    // Impact.com affiliate verification requires value=, not content=.
    other: {
      "impact-site-verification": "6c325268-1a71-4d64-b155-434cffa7c33e",
      "baidu-site-verification": "codeva-hNdoZnLLnF",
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
        {/* hreflang pairs: zh at site root, en under /en/. One line per HTML. */}
        <link rel="alternate" hrefLang={locale === "en" ? "zh-CN" : "en"} href={locale === "en" ? `${siteUrl}/` : `${siteUrl}/en/`} />
        <link rel="alternate" hrefLang={locale === "en" ? "en" : "zh-CN"} href={locale === "en" ? `${siteUrl}${basePath}/` : `${siteUrl}/`} />
        <link rel="alternate" hrefLang="x-default" href={`${siteUrl}/`} />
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
