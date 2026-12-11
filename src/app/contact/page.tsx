import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getServerLocale } from "@/lib/i18n-server";
import { Mail, MessageSquare, Bug, Handshake, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "联系我们 | Contact",
  description:
    "联系 gamecharts.cc：数据纠错、合作洽谈、广告投放或问题反馈，邮件 48 小时内回复。",
};

const CONTACT_EMAIL = "hello@gamecharts.cc";

export default async function ContactPage() {
  const locale = await getServerLocale();
  const isEn = locale === "en";

  const channels = [
    {
      icon: <Bug className="h-4 w-4 text-rose-600" />,
      zh: { title: "数据纠错", desc: "发现评分、价格或配置数据有误？告诉我们具体页面，核实后 24 小时内修正。" },
      en: { title: "Data Correction", desc: "Spot a wrong rating, price or spec? Tell us the page and we fix verified errors within 24h." },
      subject: "data-correction",
    },
    {
      icon: <Handshake className="h-4 w-4 text-indigo-600" />,
      zh: { title: "商务合作", desc: "媒体合作、内容转载、数据授权与联合活动，请附上机构与需求说明。" },
      en: { title: "Partnership", desc: "Media, syndication, data licensing or joint campaigns — include your org and needs." },
      subject: "partnership",
    },
    {
      icon: <MessageSquare className="h-4 w-4 text-emerald-600" />,
      zh: { title: "功能建议", desc: "想要新的榜单口径、对比维度或工具？被采纳的想法会在周报中致谢。" },
      en: { title: "Feature Request", desc: "Want a new chart, comparison metric or tool? Adopted ideas get credited in weekly notes." },
      subject: "feedback",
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
            ? "Questions, corrections, partnership ideas — one mailbox for everything. We reply within 48 hours on weekdays."
            : "数据纠错、合作洽谈、功能建议，一个邮箱全搞定。工作日 48 小时内回复。"}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Mail className="h-4 w-4" />
            {CONTACT_EMAIL}
          </a>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
            <Clock className="h-3 w-3" />
            {isEn ? "Replies within 48h (Mon–Fri)" : "工作日 48 小时内回复"}
          </span>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {channels.map((c) => (
          <div key={c.subject} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              {c.icon}
              <h2 className="text-sm font-bold text-slate-900">{isEn ? c.en.title : c.zh.title}</h2>
            </div>
            <p className="mt-2 text-xs leading-6 text-slate-600">{isEn ? c.en.desc : c.zh.desc}</p>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=[${c.subject}]`}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <Mail className="h-3 w-3" />
              {isEn ? "Email us" : "发邮件"}
            </a>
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
              ? "DMCA / content takedown: email with the URL and proof of ownership; we respond within 3 business days."
              : "版权/下架请求：来信附页面链接与权属证明，3 个工作日内处理。"}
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
