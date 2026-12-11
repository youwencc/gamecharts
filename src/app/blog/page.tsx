import React from "react";
import { canonicalPath } from "@/lib/canonical";
import type { Metadata } from "next";
import { getServerLocale } from "@/lib/i18n-server";
import type { Locale } from "@/lib/i18n";
import { getBlogPosts } from "@/lib/queries";
import { BlogListClient } from "@/components/BlogListClient";

export const metadata: Metadata = {
  alternates: { canonical: canonicalPath("/blog") },
  title: "编辑专栏 | Editorial Blog",
  description:
    "周更原创游戏专栏：年度十大游戏数据复盘、New 100 黑马爬升趋势解读，以及理性选购的「A vs B 值不值」硬核对比。",
};

export default async function BlogIndexPage() {
  const [locale, posts] = await Promise.all([getServerLocale(), getBlogPosts()]);
  const isEn = locale === "en";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {isEn ? "Editorial Blog & Deep Dives" : "编辑专栏与深度解读"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isEn
              ? "Two original pieces weekly: chart momentum analyses, annual roundups, and head-to-head buying guides."
              : "每周两篇原创长文：数据拆解黑马榜单、季节促销避坑指南与热门双游横向对比。"}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <BlogListClient posts={posts} locale={locale as Locale} />
      </div>
    </div>
  );
}
