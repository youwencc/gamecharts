import React from "react";
import { canonicalPath, languageAlternates } from "@/lib/canonical";
import type { Metadata } from "next";
import Link from "next/link";
import { getServerLocale } from "@/lib/i18n-server";
import { Mail, MessageCircle, Bug, Handshake, Lightbulb, Clock } from "lucide-react";

export const metadata: Metadata = (() => {
  const isEn = process.env.NEXT_PUBLIC_LOCALE === "en";
  return isEn
    ? {
        title: "Contact Us",
        description: "Reach gamecharts.cc for data corrections, partnerships or feature ideas: QQ 2591735711 / email 2591735711@qq.com / WeChat e259800.",
        alternates: {
          canonical: canonicalPath("/contact"),
          languages: languageAlternates("/contact"),
        },
      }
    : {
        title: "联系我们",
        description: "联系 gamecharts.cc：数据纠错、商务合作、功能建议。QQ 2591735711 / 邮箱 2591735711@qq.com / 微信 e259800。",
        alternates: {
          canonical: canonicalPath("/contact"),
          languages: languageAlternates("/contact"),
        },
      };
})();

const CONTACT_QQ = "2591735711";
const CONTACT_EMAIL = "2591735711@qq.com";
const CONTACT_WECHAT = "e259800";

export default async function ContactPage() {
  const locale = await getServerLocale();
  const isEn = locale === "en";

  const purposes = [
    {
      icon: <Bug className="h-4 w-4 text-rose-600" />,
      title: isEn ? "Data Correction" : "数据纠错",
      desc: isEn
        ? "Wrong rating, price or spec? Send the page URL; verified errors are fixed within 24h."
        : "评分、价格或配置数据有误？附上页面链接，核实后 24 小时内修正。",
    },
    {
      icon: <Handshake className="h-4 w-4 text-indigo-600" />,
      title: isEn ? "Partnership" : "商务合作",
      desc: isEn
        ? "Media cooperation, content syndication, data licensing — include your org and needs."
        : "媒体合作、内容转载、数据授权，请附机构名称与需求说明。",
    },
    {
      icon: <Lightbulb className="h-4 w-4 text-emerald-600" />,
      title: isEn ? "Feature Request" : "功能建议",
      desc: isEn
        ? "Want a new chart, comparison metric or tool? Ideas we adopt get credited."
        : "想要新的榜单口径、对比维度或工具？被采纳的建议会在更新中致谢。",
    },
  ];

  const channels = [
    {
      icon: <MessageCircle className="h-4 w-4 text-sky-600" />,
      label: "QQ",
      value: CONTACT_QQ,
      href: `https://wpa.qq.com/msgrd?v=3&uin=${CONTACT_QQ}&site=qq&menu=yes`,
      action: isEn ? "Start Chat" : "发起聊天",
    },
    {
      icon: <Mail className="h-4 w-4 text-indigo-600" />,
      label: isEn ? "Email" : "邮箱",
      value: CONTACT_EMAIL,
      href: `mailto:${CONTACT_EMAIL}`,
      action: isEn ? "Write Email" : "写邮件",
    },
    {
      icon: <MessageCircle className="h-4 w-4 text-emerald-600" />,
      label: isEn ? "WeChat" : "微信",
      value: CONTACT_WECHAT,
      href: null,
      action: isEn ? "Add by ID" : "搜索添加",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-9 sm:px-6 space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {isEn ? "Contact gamecharts.cc" : "联系我们"}
        </h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          {isEn
            ? "Data corrections, partnership, feature ideas — reach us via QQ, email or WeChat."
            : "数据纠错、商务合作、功能建议，通过 QQ、邮箱或微信联系。"}
        </p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {channels.map((c) => (
            <div key={c.label} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center gap-2">
                {c.icon}
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{c.label}</span>
              </div>
              <p className="mt-2 font-mono text-sm font-bold text-slate-900 select-all">{c.value}</p>
              {c.href ? (
                <a
                  href={c.href}
                  target={c.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {c.action}
                </a>
              ) : (
                <span className="mt-2.5 inline-block rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500">
                  {c.action}
                </span>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
          <Clock className="h-3 w-3" />
          {isEn ? "Replies within 48h on weekdays" : "工作日 48 小时内回复"}
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {purposes.map((p) => (
          <div key={p.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              {p.icon}
              <h2 className="text-sm font-bold text-slate-900">{p.title}</h2>
            </div>
            <p className="mt-2 text-xs leading-6 text-slate-600">{p.desc}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
        <h2 className="text-base font-bold text-slate-900">
          {isEn ? "Before you write" : "写信前先看这里"}
        </h2>
        <ul className="mt-3 space-y-2 text-xs leading-6 text-slate-600">
          <li>
            {isEn
              ? "Price differences: store prices change in real time; our snapshot updates daily. Confirm the store region first."
              : "价格差异：商店价格实时变动，本站数据每日快照更新，请先确认商店区域与时点。"}
          </li>
          <li>
            {isEn
              ? "Chart placement questions: every chart publishes its weighting formula on the About page."
              : "榜单排名疑问：每个榜单的排序权重口径都在「关于」页公开。"}
          </li>
          <li>
            {isEn
              ? "Copyright / takedown: include the page URL and proof of ownership; handled within 3 business days."
              : "版权/下架请求：附页面链接与权属证明，3 个工作日内处理。"}
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link href="/about" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            {isEn ? "About & Methodology" : "关于与口径说明"}
          </Link>
          <Link href="/charts/top-100" className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            {isEn ? "Global Top 100" : "全球 Top 100"}
          </Link>
        </div>
      </section>
    </div>
  );
}
