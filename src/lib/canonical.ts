// Canonical URL helper honoring the /en mirror base path.
// next/metadata does NOT apply basePath to alternates.canonical, so pages
// call canonicalPath("/charts") -> https://gamecharts.cc/en/charts (en build)
// or https://gamecharts.cc/charts (zh build).
export function canonicalPath(path: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://gamecharts.cc";
  const prefix = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return `${base}${prefix}${path}`;
}

// Per-page hreflang pair: zh at site root, en under /en/.
// Pass into metadata.alternates.languages so each page (not just the homepage)
// declares its own language variants — the old layout-wide hreflang pointed
// every page at the homepage, which broke language targeting in search.
export function languageAlternates(path: string): Record<string, string> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://gamecharts.cc";
  return {
    "zh-CN": `${base}${path}`,
    en: `${base}/en${path === "/" ? "/" : path}`,
  };
}
