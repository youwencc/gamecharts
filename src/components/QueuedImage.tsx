"use client";

import React, { useState } from "react";

/**
 * ResilientImage — SSR-rendered <img> with auto-retry and webp→jpg fallback.
 *
 * Why: CN visitors reach Cloudflare via trans-pacific links; a few image
 * requests stall on lossy handshakes and the browser gives up (broken
 * thumbnails that "fix themselves on refresh"). Retrying the same URL,
 * then a cache-busted URL, then the .jpg twin removes that failure mode
 * without leaving the img out of the SSR HTML (SEO / LCP stay intact).
 *
 * Expects src to be the .webp twin (data layer rewrites coverImage);
 * falls back to the original .jpg when webp keeps failing.
 */

const MAX_SAME_SRC_RETRIES = 2; // transient stall: retry identical URL
const MAX_CACHE_BUST_RETRIES = 1; // poisoned edge/browser cache: bust once

type ResilientImageProps = {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  width?: number;
  height?: number;
  loading?: "eager" | "lazy";
};

function toJpg(src: string) {
  return src.replace(/\.webp$/i, ".jpg");
}

export function QueuedImage(props: ResilientImageProps) {
  const { src, alt, className, style, width, height, loading = "lazy" } = props;
  // currentSrc may carry a ?r=N cache-buster; displaySrc strips it for caching
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const jpgSrc = toJpg(src);
  let nextSrc = src; // 1st: webp as-is
  if (attempt > MAX_SAME_SRC_RETRIES && attempt <= MAX_SAME_SRC_RETRIES + MAX_CACHE_BUST_RETRIES) {
    nextSrc = `${src}?r=${attempt}`; // busted webp
  } else if (attempt > MAX_SAME_SRC_RETRIES + MAX_CACHE_BUST_RETRIES) {
    nextSrc = `${jpgSrc}?r=${attempt}`; // busted jpg
  }

  const handleError = () => {
    if (attempt >= MAX_SAME_SRC_RETRIES + MAX_CACHE_BUST_RETRIES + 1) {
      setFailed(true);
      return;
    }
    setAttempt((n) => n + 1);
  };

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-[10px] text-slate-400 ${className ?? ""}`}
        style={style}
      >
        {alt}
      </div>
    );
  }

  return (
    <img
      key={attempt}
      src={nextSrc}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      onError={handleError}
      onLoad={() => setLoaded(true)}
      style={{ ...style, opacity: loaded ? undefined : 0 }}
      className={`transition-opacity duration-300 ${className ?? ""}`}
    />
  );
}
