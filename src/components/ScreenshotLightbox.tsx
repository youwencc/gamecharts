"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/**
 * 游戏截图墙：缩略图单行固定 4 张，超出一屏时用左右箭头轮播切换；
 * 点击缩略图打开全屏灯箱，支持左右切换与键盘操作。纯展示组件，无外部依赖。
 */
export function ScreenshotLightbox({
  images,
  title,
  isEn,
}: {
  images: string[];
  title: string;
  isEn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [start, setStart] = useState(0);
  const multi = images.length > 1;
  const THUMB_SLOTS = 4;
  const canScroll = images.length > THUMB_SLOTS;

  const close = useCallback(() => setOpen(false), []);
  const prev = useCallback(
    () => setIndex((i) => (i - 1 + images.length) % images.length),
    [images.length]
  );
  const next = useCallback(
    () => setIndex((i) => (i + 1) % images.length),
    [images.length]
  );
  const scrollStrip = useCallback(
    (dir: 1 | -1) =>
      setStart((s) => (s + dir + images.length) % images.length),
    [images.length]
  );

  // 缩略图窗口：单行 4 个槽位，循环轮播；总数不超过 4 时全部平铺
  const thumbIdxs = canScroll
    ? Array.from({ length: THUMB_SLOTS }, (_, k) => (start + k) % images.length)
    : images.map((_, i) => i);

  // 键盘导航 + 打开时锁定背景滚动
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close, prev, next]);

  const alt = (i: number) => `${title} ${isEn ? "screenshot" : "实况截图"} ${i + 1}`;

  return (
    <>
      <div className="flex items-center gap-2">
        {canScroll && (
          <button
            type="button"
            onClick={() => scrollStrip(-1)}
            aria-label={isEn ? "Previous screenshots" : "上一组截图"}
            className="shrink-0 rounded-full border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        <div className="grid flex-1 grid-cols-4 gap-3">
          {thumbIdxs.map((i) => (
            <button
              key={images[i]}
              type="button"
              onClick={() => {
                setIndex(i);
                setOpen(true);
              }}
              aria-label={`${alt(i)} — ${isEn ? "click to enlarge" : "点击放大"}`}
              className="group block cursor-zoom-in overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs transition hover:border-indigo-300 hover:shadow-sm"
            >
              <img
                src={images[i]}
                alt={alt(i)}
                loading="lazy"
                className="aspect-video w-full object-cover transition group-hover:scale-[1.03]"
              />
            </button>
          ))}
        </div>
        {canScroll && (
          <button
            type="button"
            onClick={() => scrollStrip(1)}
            aria-label={isEn ? "More screenshots" : "下一组截图"}
            className="shrink-0 rounded-full border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? `${title} screenshots` : `${title} 游戏截图`}
          onClick={close}
          className="animate-fade-in fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={close}
            aria-label={isEn ? "Close" : "关闭"}
            className="absolute right-3 top-3 z-10 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          {multi && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                aria-label={isEn ? "Previous screenshot" : "上一张"}
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20 sm:left-4"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                aria-label={isEn ? "Next screenshot" : "下一张"}
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20 sm:right-4"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <img
            src={images[index]}
            alt={alt(index)}
            onClick={(e) => e.stopPropagation()}
            draggable={false}
            className="max-h-[85vh] max-w-full select-none rounded-lg object-contain"
          />

          {multi && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-xs font-semibold tabular-nums text-white/85">
              {index + 1} / {images.length}
            </div>
          )}
        </div>
      )}
    </>
  );
}
