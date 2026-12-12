"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { AuthModal } from "./AuthModal";
import { ShareCardModal, type ShareCardData } from "./ShareCardModal";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n";
import { CheckCircle2, Info } from "lucide-react";

export interface ClientUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "info";
}

interface AppContextValue {
  locale: Locale;
  isSwitchingLocale: boolean;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  user: ClientUser | null;
  authLoading: boolean;
  watchlistIds: Set<number>;
  isInWatchlist: (gameId: number) => boolean;
  toggleWatchlist: (gameId: number, title?: string) => boolean;
  removeWatchlistId: (gameId: number) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  openAuthModal: (tab?: "login" | "register") => void;
  openShareCard: (data: ShareCardData) => void;
  notify: (message: string, tone?: "success" | "info") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const WATCHLIST_STORAGE_KEY = "gamecharts:watchlist";

export function AppProvider({
  children,
  initialLocale = "zh",
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [isSwitchingLocale, startTransition] = useTransition();
  const [user, setUser] = useState<ClientUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [watchlistArr, setWatchlistArr] = useState<number[]>([]);

  // Static build: hydrate watchlist from localStorage on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(WATCHLIST_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setWatchlistArr(parsed.filter((x): x is number => typeof x === "number"));
        }
      }
    } catch {
      // ignore malformed storage
    }
    try {
      const demoRaw = localStorage.getItem("gamecharts:demo-user");
      if (demoRaw) setUser(JSON.parse(demoRaw));
    } catch {
      // ignore
    }
    setAuthLoading(false);
  }, []);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [shareData, setShareData] = useState<ShareCardData | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, tone: "success" | "info" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const persistWatchlist = useCallback((ids: number[]) => {
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // storage unavailable (private mode etc.) — keep in-memory only
    }
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;
      // Locale lives in the URL directory (/en/ mirror), not cookies — each
      // language is a distinct crawlable URL set. Navigate to the counterpart.
      // Cloudflare Pages serves foo.html at /foo and dir/index.html at /dir,
      // so targets stay extension-less (old code appended ".html", turning
      // the homepage pair into /en.html and ".html" — both dead links).
      let rest = window.location.pathname.replace(/\/$/, "");
      if (rest === "/en" || rest.startsWith("/en/")) rest = rest.slice(3);
      rest = rest.replace(/\.html$/, "").replace(/\/index$/, "");
      window.location.href = next === "en" ? `/en${rest}` : rest || "/";
    },
    [locale]
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === "zh" ? "en" : "zh");
  }, [locale, setLocale]);

  const refreshSession = useCallback(async () => {
    // Static build: no auth backend, session/watchlist live in localStorage only.
    setAuthLoading(false);
  }, []);

  const watchlistIds = useMemo(() => new Set(watchlistArr), [watchlistArr]);

  const isInWatchlist = useCallback(
    (gameId: number) => watchlistIds.has(gameId),
    [watchlistIds]
  );

  const toggleWatchlist = useCallback(
    (gameId: number, title?: string): boolean => {
      const wasSaved = watchlistIds.has(gameId);
      const saved = !wasSaved;
      const next = saved
        ? [...watchlistArr, gameId]
        : watchlistArr.filter((id) => id !== gameId);
      setWatchlistArr(next);
      persistWatchlist(next);
      if (saved) {
        notify(
          locale === "en"
            ? title
              ? `Added to watchlist: ${title}`
              : "Added to watchlist"
            : title
            ? `已加入心愿单：《${title}》`
            : "已加入心愿单"
        );
      } else {
        notify(
          locale === "en"
            ? title
              ? `Removed from watchlist: ${title}`
              : "Removed from watchlist"
            : title
            ? `已移出心愿单：《${title}》`
            : "已移出心愿单",
          "info"
        );
      }
      return saved;
    },
    [locale, notify, watchlistArr, watchlistIds]
  );

  const removeWatchlistId = useCallback((gameId: number) => {
    setWatchlistArr((prev) => {
      const next = prev.filter((id) => id !== gameId);
      persistWatchlist(next);
      return next;
    });
  }, []);

  const logout = useCallback(async () => {
    // Static build: session is local-only, nothing to sign out server-side.
    setUser(null);
    notify(locale === "en" ? "Signed out successfully" : "已安全退出账号", "info");
  }, [locale, notify]);
  const openAuthModal = useCallback((tab: "login" | "register" = "login") => {
    setAuthTab(tab);
    setAuthOpen(true);
  }, []);

  const openShareCard = useCallback((data: ShareCardData) => {
    setShareData(data);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      locale,
      isSwitchingLocale,
      setLocale,
      toggleLocale,
      user,
      authLoading,
      watchlistIds,
      isInWatchlist,
      toggleWatchlist,
      removeWatchlistId,
      refreshSession,
      logout,
      openAuthModal,
      openShareCard,
      notify,
    }),
    [
      locale,
      isSwitchingLocale,
      setLocale,
      toggleLocale,
      user,
      authLoading,
      watchlistIds,
      isInWatchlist,
      toggleWatchlist,
      removeWatchlistId,
      refreshSession,
      logout,
      openAuthModal,
      openShareCard,
      notify,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {authOpen && (
        <AuthModal
          key={authTab}
          initialTab={authTab}
          locale={locale}
          onClose={() => setAuthOpen(false)}
          onSuccess={async (nextUser) => {
            setUser(nextUser);
            setAuthOpen(false);
            await refreshSession();
            notify(
              locale === "en"
                ? `Welcome back, ${nextUser.name}`
                : `欢迎回来，${nextUser.name}`
            );
          }}
        />
      )}
      <ShareCardModal
        data={shareData}
        locale={locale}
        onClose={() => setShareData(null)}
        onCopied={(msg) => notify(msg)}
      />
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg ring-1 ring-white/10"
            >
              {t.tone === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <Info className="h-4 w-4 text-indigo-300 shrink-0" />
              )}
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
