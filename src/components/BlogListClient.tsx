"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { BlogPost } from "@/db/schema";
import type { Locale } from "@/lib/i18n";
import { blogCategoryLoc, blogExcerptLoc, blogTitleLoc } from "@/lib/i18n";
import { BLOG_CATEGORIES } from "@/lib/constants";
import { BookOpen, Clock, Eye } from "lucide-react";

export function BlogListClient({ posts, locale }: { posts: BlogPost[]; locale: Locale }) {
  const isEn = locale === "en";
  const [activeCat, setActiveCat] = useState<string>("全部");

  // Static build: read ?category= from the URL on mount (no server roundtrip).
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const cat = sp.get("category");
    if (cat && BLOG_CATEGORIES.includes(cat as (typeof BLOG_CATEGORIES)[number])) {
      setActiveCat(cat);
    }
  }, []);

  const visible = useMemo(
    () => (activeCat === "全部" ? posts : posts.filter((p) => p.category === activeCat)),
    [posts, activeCat]
  );

  const selectCat = (cat: string) => {
    setActiveCat(cat);
    const url = cat === "全部" ? "/blog" : `/blog?category=${encodeURIComponent(cat)}`;
    window.history.replaceState(null, "", url);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {BLOG_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => selectCat(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeCat === cat
                ? "bg-indigo-600 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {blogCategoryLoc(cat, locale)}
          </button>
        ))}
      </div>

      <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
          >
            <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
              <img
                  src={post.coverImage}
                  alt={blogTitleLoc(post, locale)}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 shadow-2xs">
                {blogCategoryLoc(post.category, locale)}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h2 className="text-base font-extrabold leading-6 text-slate-900 group-hover:text-indigo-600 transition-colors">
                {blogTitleLoc(post, locale)}
              </h2>
              <p className="mt-2 flex-1 text-xs leading-6 text-slate-600 line-clamp-3">
                {blogExcerptLoc(post, locale)}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3 w-3" />
                  {post.authorName}
                </span>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-0.5">
                    <Clock className="h-3 w-3" />
                    {post.readMinutes}m
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <Eye className="h-3 w-3" />
                    {(post.viewsCount / 1000).toFixed(1)}k
                  </span>
                  <span>{post.publishedAt}</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {isEn ? null : null}
    </>
  );
}
