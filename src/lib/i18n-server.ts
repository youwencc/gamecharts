import { LOCALE_COOKIE, normalizeLocale, type Locale } from "./i18n";

// Static export: no request cookies available. Default locale (zh) is baked
// in at build time; the client-side i18n toggle still works at runtime.
export async function getServerLocale(): Promise<Locale> {
  return normalizeLocale(undefined);
}

export { LOCALE_COOKIE };
