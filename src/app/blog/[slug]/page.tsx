import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogPostBySlug, getBlogPosts } from "@/lib/queries";
import { getServerLocale } from "@/lib/i18n-server";

export function generateStaticParams() {
  return getBlogPosts().map((p) => ({ slug: p.slug }));
}
import { buildArticleJsonLd } from "@/lib/schema-org";
import { parseMarkdown } from "@/lib/markdown";
import { MarkdownArticle } from "@/components/MarkdownArticle";
import { DealCtaButton } from "@/components/DealCtaButton";
import { getScoreBadgeClasses } from "@/lib/constants";
import {
  blogCategoryLoc,
  blogExcerptLoc,
  blogGeoSummaryLoc,
  blogRoleLoc,
  blogTitleLoc,
  gameTitleLoc,
} from "@/lib/i18n";
import { Calendar, ChevronRight, Clock, Globe, Quote, User } from "lucide-react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getBlogPostBySlug(slug);
  if (!data) return { title: "Article Not Found" };
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  // BlogPost has no En fields yet; fall back to zh title + category mapping.
  const catEn = blogCategoryLoc(data.post.category, "en");
  return {
    title: isEn ? `${data.post.titleZh} | ${catEn}` : data.post.titleZh,
    description: data.post.excerptZh,
    keywords: [data.post.titleZh, data.post.category],
    alternates: {
      canonical: canonicalPath(`/blog/${slug}`),
      languages: languageAlternates(`/blog/${slug}`),
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [locale, data] = await Promise.all([getServerLocale(), getBlogPostBySlug(slug)]);
  if (!data) notFound();

  const isEn = locale === "en";
  const { post, relatedGames, otherPosts } = data;
  const headings = parseMarkdown(post.contentMarkdown).filter(
    (b): b is { type: "h2"; text: string; id: string } => b.type === "h2"
  );
  const jsonLd = buildArticleJsonLd(post);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-indigo-600">{isEn ? "Home" : "首页"}</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <Link href="/blog" className="hover:text-indigo-600">{isEn ? "Blog" : "编辑专栏"}</Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="truncate font-medium text-slate-800">
            {blogCategoryLoc(post.category, locale)}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <article className="lg:col-span-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="relative aspect-[16/8] w-full overflow-hidden bg-slate-100">
              <img src={post.coverImage} alt={blogTitleLoc(post, locale)} className="h-full w-full object-cover" />
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700">
                  {blogCategoryLoc(post.category, locale)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  {post.authorName} · {blogRoleLoc(post, locale)}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {post.publishedAt}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {isEn ? `${post.readMinutes} min read` : `约 ${post.readMinutes} 分钟阅读`}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">
                {blogTitleLoc(post, locale)}
              </h1>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {blogExcerptLoc(post, locale)}
              </p>

              <div className="my-6 rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-4 flex items-start gap-2.5">
                <Quote className="mt-0.5 h-4 w-4 text-indigo-600 shrink-0" />
                <div className="text-xs leading-6 text-indigo-950">
                  <span className="mr-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {isEn ? "Key Summary" : "核心结论摘要"}
                  </span>
                  {blogGeoSummaryLoc(post, locale)}
                </div>
              </div>

              {isEn && (
                <div className="mb-5 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
                  <Globe className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <span>
                    The headline and executive summary above are translated into English; the original long-form editorial body is published in Simplified Chinese below.
                  </span>
                </div>
              )}

              <MarkdownArticle content={post.contentMarkdown} />
            </div>
          </article>

          <aside className="lg:col-span-4 space-y-6">
            {headings.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {isEn ? "Table of Contents" : "本文目录"}
                </h2>
                <ul className="mt-3 space-y-2 text-xs">
                  {headings.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="block font-medium text-slate-700 hover:text-indigo-600 transition">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedGames.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h2 className="text-sm font-bold text-slate-900">
                  {isEn ? "Live Deals Mentioned" : "本文提及游戏实时史低"}
                </h2>
                <div className="mt-3 space-y-3">
                  {relatedGames.map((g) => (
                    <div key={g.id} className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                      <div className="flex items-center gap-2.5">
                        <Link href={`/games/${g.slug}`} className="shrink-0">
                          <img src={g.coverImage} alt={gameTitleLoc(g, locale)} loading="lazy" className="h-11 w-16 rounded-md object-cover" />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link href={`/games/${g.slug}`} className="block truncate text-xs font-bold text-slate-900 hover:text-indigo-600">
                            {gameTitleLoc(g, locale)}
                          </Link>
                          <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${getScoreBadgeClasses(g.metacritic)}`}>
                            MC {g.metacritic}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2.5 flex justify-end">
                        <DealCtaButton deal={g.bestDeal} isUpcoming={g.isUpcoming} className="w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-slate-900">
                {isEn ? "More Features" : "延伸阅读"}
              </h2>
              <div className="mt-3 space-y-3">
                {otherPosts.map((op) => (
                  <Link key={op.slug} href={`/blog/${op.slug}`} className="block group">
                    <div className="text-[11px] font-semibold text-indigo-600">
                      {blogCategoryLoc(op.category, locale)} · {op.publishedAt}
                    </div>
                    <div className="mt-0.5 text-xs font-bold leading-5 text-slate-800 group-hover:text-indigo-600">
                      {blogTitleLoc(op, locale)}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
