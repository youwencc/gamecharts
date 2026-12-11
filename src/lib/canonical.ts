// Canonical URL helper honoring the /en mirror base path.
// next/metadata does NOT apply basePath to alternates.canonical, so pages
// call canonicalPath("/charts") -> https://gamecharts.cc/en/charts (en build)
// or https://gamecharts.cc/charts (zh build).
export function canonicalPath(path: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://gamecharts.cc";
  const prefix = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return `${base}${prefix}${path}`;
}
