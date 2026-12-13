"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  THEME_COOKIE_KEY,
  THEME_STORAGE_KEY,
} from "@/lib/appPreferences";
import type { ThemeContextValue, ThemeMode } from "@/types/theme";

const ThemeContext = createContext<ThemeContextValue | null>(null);

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const listeners = new Set<() => void>();
let clientThemeCache: ThemeMode | null = null;

function readClientTheme(fallback: ThemeMode): ThemeMode {
  if (typeof window === "undefined") return fallback;
  if (clientThemeCache) return clientThemeCache;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      clientThemeCache = stored;
      return stored;
    }
  } catch {
    // ignore storage access issues
  }
  const docTheme = document.documentElement.dataset.theme;
  if (docTheme === "light" || docTheme === "dark") {
    clientThemeCache = docTheme;
    return docTheme;
  }
  clientThemeCache = fallback;
  return fallback;
}

function applyThemeToDom(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}

function persistTheme(theme: ThemeMode) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore storage access issues
  }
  document.cookie = `${THEME_COOKIE_KEY}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emitThemeChange(nextTheme: ThemeMode) {
  clientThemeCache = nextTheme;
  applyThemeToDom(nextTheme);
  persistTheme(nextTheme);
  listeners.forEach((listener) => listener());
}

export function ThemeProvider({
  children,
  initialTheme = "light",
}: {
  children: ReactNode;
  initialTheme?: ThemeMode;
}) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    () => readClientTheme(initialTheme),
    () => initialTheme,
  );

  useIsomorphicLayoutEffect(() => {
    applyThemeToDom(theme);
    persistTheme(theme);
  }, [theme]);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    emitThemeChange(nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    const current = readClientTheme(initialTheme);
    emitThemeChange(current === "dark" ? "light" : "dark");
  }, [initialTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme,
    }),
    [setTheme, theme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useThemeContext() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useThemeContext must be used inside ThemeProvider");
  }

  return context;
}
