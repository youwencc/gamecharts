"use client";

import React, { useState } from "react";
import type { UserReview } from "@/db/schema";
import { useApp } from "./AppProvider";
import { MessageSquarePlus, Star, ThumbsUp } from "lucide-react";

interface GameReviewsClientProps {
  gameSlug: string;
  initialReviews: UserReview[];
}

const REVIEWS_KEY = "gamecharts:local-reviews";

export function GameReviewsClient({ gameSlug, initialReviews }: GameReviewsClientProps) {
  const { locale, user, notify } = useApp();
  const isEn = locale === "en";
  const [reviews, setReviews] = useState<UserReview[]>(initialReviews);
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState(9);
  const [platform, setPlatform] = useState<"PC" | "PS5" | "Xbox" | "Switch">("PC");
  const [playtimeHours, setPlaytimeHours] = useState(25);
  const [commentZh, setCommentZh] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [votedIds, setVotedIds] = useState<Set<number>>(new Set());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // Static build: reviews are stored locally in localStorage.
    if (!commentZh.trim()) {
      setError(isEn ? "Please write a short review first." : "请先写下你的短评");
      return;
    }
    const review: UserReview = {
      id: Date.now(),
      gameId: 0,
      userId: null,
      authorName: user ? user.name : authorName.trim() || "匿名玩家",
      rating,
      platform,
      playtimeHours,
      commentZh: commentZh.trim(),
      helpfulCount: 0,
      createdAt: new Date(),
    };
    try {
      const raw = localStorage.getItem(REVIEWS_KEY);
      const all: UserReview[] = raw ? JSON.parse(raw) : [];
      all.push({ ...review, createdAt: review.createdAt.toISOString() as unknown as Date });
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(all));
    } catch {
      // storage unavailable — review stays in-memory for this page view
    }
    setReviews((prev) => [review, ...prev]);
    setCommentZh("");
    notify(isEn ? "Review published (saved locally)!" : "你的中文短评已发布（本机保存）！");
  };

  const voteHelpful = async (id: number) => {
    if (votedIds.has(id)) return;
    setVotedIds((prev) => new Set(prev).add(id));
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
    );
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            {isEn ? "Community Reviews" : "玩家社区短评"} (
            <span className="tabular-nums">{reviews.length}</span>)
          </h2>
        </div>
        <span className="text-[11px] text-slate-400">
          {isEn ? "1–10 score & logged playtime" : "支持 1–10 分主观打分与游玩时长记录"}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 space-y-3"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              {isEn ? "Name" : "昵称"}
            </label>
            {user ? (
              <div className="flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800">
                {user.name}
              </div>
            ) : (
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={isEn ? "Your display name" : "输入你的昵称"}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs focus:border-indigo-500 focus:outline-none"
              />
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              {isEn ? "Score (1–10)" : "你的评分（1–10）"}
            </label>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-emerald-700 tabular-nums"
            >
              {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 10{" "}
                  {n >= 9
                    ? isEn
                      ? "(Masterpiece)"
                      : "（神作必玩）"
                    : n >= 7
                    ? isEn
                      ? "(Recommended)"
                      : "（值得推荐）"
                    : isEn
                    ? "(Mixed)"
                    : "（见仁见智）"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              {isEn ? "Platform" : "游玩平台"}
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as typeof platform)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
            >
              <option value="PC">PC</option>
              <option value="PS5">PS5</option>
              <option value="Xbox">Xbox</option>
              <option value="Switch">Switch</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              {isEn ? "Hours Played" : "游玩时长（小时）"}
            </label>
            <input
              type="number"
              min={0}
              max={5000}
              value={playtimeHours}
              onChange={(e) => setPlaytimeHours(Number(e.target.value) || 0)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs tabular-nums focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <textarea
          rows={3}
          required
          minLength={6}
          maxLength={500}
          value={commentZh}
          onChange={(e) => setCommentZh(e.target.value)}
          placeholder={
            isEn
              ? "Share thoughts on combat, performance, story, or deal value (min 6 characters)..."
              : "聊聊手感、优化、剧情或史低性价比，给后来玩家一点真实参考（至少 6 个字）..."
          }
          className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs leading-6 text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />

        {error && (
          <div className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700 border border-rose-200">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting
              ? isEn
                ? "Posting..."
                : "发布中..."
              : isEn
              ? "Post Review"
              : "发布短评"}
          </button>
        </div>
      </form>

      <div className="mt-5 divide-y divide-slate-100">
        {reviews.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            {isEn ? "No player reviews yet. Be the first to review!" : "暂无玩家短评，来写下第一条真实体验吧。"}
          </p>
        ) : (
          reviews.map((rev) => {
            const voted = votedIds.has(rev.id);
            return (
              <article key={rev.id} className="py-4 first:pt-1 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{rev.authorName}</span>
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-700 tabular-nums">
                      <Star className="h-3 w-3 fill-emerald-500 text-emerald-500" />
                      {rev.rating}/10
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {rev.platform}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {isEn ? `${rev.playtimeHours}h played` : `已玩 ${rev.playtimeHours}h`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => voteHelpful(rev.id)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium tabular-nums transition ${
                      voted
                        ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    {isEn ? "Helpful" : "有用"} {rev.helpfulCount}
                  </button>
                </div>
                <p className="mt-2 text-xs leading-6 text-slate-700">{rev.commentZh}</p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
