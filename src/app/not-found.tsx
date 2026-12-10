import React from "react";
import Link from "next/link";
import { getServerLocale } from "@/lib/i18n-server";
import { Compass } from "lucide-react";

export default async function NotFound() {
  const locale = await getServerLocale();
  const isEn = locale === "en";

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <Compass className="h-7 w-7" />
      </span>
      <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-indigo-600">
        404 · PAGE NOT FOUND
      </p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
        {isEn ? "Chart or Game Not Found" : "未找到该榜单或游戏页面"}
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        {isEn
          ? "This entry isn't indexed yet or the link may have moved. Head back home or browse New Releases 100."
          : "该条目可能尚未入库或链接地址有误，你可以返回首页或浏览最新的 Top 100 榜单。"}
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link href="/" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700">
          {isEn ? "Back Home" : "返回首页"}
        </Link>
        <Link href="/charts/new-100" className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
          {isEn ? "New Releases 100" : "新游排行榜 100"}
        </Link>
      </div>
    </div>
  );
}
