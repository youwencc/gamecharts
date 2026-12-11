import { LOCALE_COOKIE, normalizeLocale, type Locale } from "./i18n";
import { headers } from "next/headers";

// Static export: two full builds. The /en/ mirror is produced by rebuilding
// with NEXT_PUBLIC_LOCALE=en; server components read the build-time env so
// every page renders fully in its language without runtime cookies.
export async function getServerLocale(): Promise<Locale> {
  return normalizeLocale(process.env.NEXT_PUBLIC_LOCALE);
}

export { LOCALE_COOKIE };
