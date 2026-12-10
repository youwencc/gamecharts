import React from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="28" height="28" rx="7" fill="#4F46E5" />
        <rect x="6" y="14" width="3.6" height="8" rx="1.4" fill="#C7D2FE" />
        <rect x="12.2" y="10" width="3.6" height="12" rx="1.4" fill="#FFFFFF" />
        <rect x="18.4" y="6" width="3.6" height="16" rx="1.4" fill="#34D399" />
      </svg>
      {!compact && (
        <span className="text-[17px] font-extrabold tracking-tight text-slate-900">
          全球游戏排行榜 <span className="text-indigo-600">gamecharts</span>
        </span>
      )}
    </span>
  );
}
