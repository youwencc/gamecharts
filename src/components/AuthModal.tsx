"use client";

import React, { useState } from "react";
import { X, Shield, Sparkles } from "lucide-react";
import type { ClientUser } from "./AppProvider";
import type { Locale } from "@/lib/i18n";

interface AuthModalProps {
  initialTab: "login" | "register";
  locale?: Locale;
  onClose: () => void;
  onSuccess: (user: ClientUser) => void;
}

export function AuthModal({
  initialTab,
  locale = "zh",
  onClose,
  onSuccess,
}: AuthModalProps) {
  const isEn = locale === "en";
  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

    const submit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      // Static build: no auth backend. Registration is disabled; any email
      // signs in as a local-only demo user kept in localStorage.
      if (tab !== "login") {
        setError(
          isEn
            ? "Accounts are disabled on the static build. Sign in with any email for a local demo session."
            : "静态版已停用注册。用任意邮箱登录即可获得本地演示会话。"
        );
        return;
      }
      if (!email.trim() || !password.trim()) {
        setError(isEn ? "Please enter email and password." : "请输入邮箱与密码");
        return;
      }
      const demoUser = {
        id: 0,
        email: email.trim(),
        name: email.trim().split("@")[0] || "player",
        role: "user",
      };
      try {
        localStorage.setItem("gamecharts:demo-user", JSON.stringify(demoUser));
      } catch {
        // storage unavailable — session stays in-memory
      }
      onSuccess(demoUser);
    };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {tab === "login"
                ? isEn
                  ? "Sign in to gamecharts.cc"
                  : "登录 gamecharts.cc"
                : isEn
                ? "Create Player Account"
                : "注册玩家账号"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEn
                ? "Sync your watchlist, price targets, and reviews across devices"
                : "跨设备同步你的心愿单、史低目标价与社区短评"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label={isEn ? "Close" : "关闭弹窗"}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setError(null);
            }}
            className={`rounded-md py-1.5 transition ${
              tab === "login" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
            }`}
          >
            {isEn ? "Sign In" : "账号登录"}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setError(null);
            }}
            className={`rounded-md py-1.5 transition ${
              tab === "register" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
            }`}
          >
            {isEn ? "Register" : "免费注册"}
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-3">
          {tab === "register" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                {isEn ? "Display Name" : "玩家昵称"}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isEn ? "e.g. NightCityRunner" : "例如：夜之城漫游者"}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {isEn ? "Email" : "电子邮箱"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              {isEn ? "Password" : "密码"}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isEn ? "At least 6 characters" : "至少 6 位字符"}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-10 w-full rounded-lg bg-indigo-600 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting
              ? isEn
                ? "Please wait..."
                : "处理中..."
              : tab === "login"
              ? isEn
                ? "Sign In"
                : "立即登录"
              : isEn
              ? "Create Account"
              : "创建账号并登录"}
          </button>
        </form>

        {tab === "login" && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 text-[11px] font-semibold text-slate-600">
              {isEn ? "Quick-fill demo accounts:" : "快捷填充体验账号："}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail("player@gamecharts.cc");
                  setPassword("Player2026!");
                }}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
              >
                <Sparkles className="h-3 w-3 text-emerald-600" />
                {isEn ? "Demo Player" : "普通玩家号"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("editor@gamecharts.cc");
                  setPassword("Editor2026!");
                }}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
              >
                <Shield className="h-3 w-3 text-indigo-600" />
                {isEn ? "Editor Admin" : "编辑部管理号"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
