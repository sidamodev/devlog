'use client';

import {
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type Theme,
} from '@/lib/theme-script';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

const MEDIA_QUERY = '(prefers-color-scheme: dark)';

type ThemeContextValue = {
  theme: Theme;
  resolvedTheme: ResolvedTheme | undefined;
  systemTheme: ResolvedTheme | undefined;
  setTheme: (next: Theme | ((prev: Theme) => Theme)) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const themeListeners = new Set<() => void>();
let fallbackMemoryTheme: Theme | null = null;

const isTheme = (value: unknown): value is Theme =>
  value === 'light' || value === 'dark' || value === 'system';

const readStoredTheme = (defaultTheme: Theme): Theme => {
  if (typeof window === 'undefined') return defaultTheme;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch {
    if (fallbackMemoryTheme) return fallbackMemoryTheme;
  }
  return fallbackMemoryTheme ?? defaultTheme;
};

const getSystemTheme = (): ResolvedTheme => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia(MEDIA_QUERY).matches ? 'dark' : 'light';
};

const applyResolvedTheme = (resolved: ResolvedTheme) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
};

const notifyThemeListeners = () => {
  themeListeners.forEach((listener) => listener());
};

const subscribeTheme = (callback: () => void) => {
  themeListeners.add(callback);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      fallbackMemoryTheme = null;
      callback();
    }
  };

  window.addEventListener('storage', handleStorage);
  return () => {
    themeListeners.delete(callback);
    window.removeEventListener('storage', handleStorage);
  };
};

const subscribeSystemTheme = (callback: () => void) => {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return () => {};
  }
  const media = window.matchMedia(MEDIA_QUERY);
  media.addEventListener('change', callback);
  return () => {
    media.removeEventListener('change', callback);
  };
};

type ThemeProviderProps = {
  children: ReactNode;
  defaultTheme?: Theme;
};

export function ThemeProvider({ children, defaultTheme = 'system' }: ThemeProviderProps) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    () => readStoredTheme(defaultTheme),
    () => defaultTheme,
  );

  const systemTheme = useSyncExternalStore<ResolvedTheme | undefined>(
    subscribeSystemTheme,
    getSystemTheme,
    () => undefined,
  );

  const resolvedTheme: ResolvedTheme | undefined =
    systemTheme === undefined ? undefined : theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    if (!resolvedTheme) return;
    applyResolvedTheme(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback(
    (next: Theme | ((prev: Theme) => Theme)) => {
      const current = readStoredTheme(defaultTheme);
      const target = typeof next === 'function' ? next(current) : next;
      fallbackMemoryTheme = target;

      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, target);
      } catch {
        // localStorage 접근 불가 환경에서는 메모리 폴백 유지
      }

      const resolved: ResolvedTheme = target === 'system' ? getSystemTheme() : target;
      applyResolvedTheme(resolved);
      notifyThemeListeners();
    },
    [defaultTheme],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      systemTheme,
      setTheme,
    }),
    [theme, resolvedTheme, systemTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

const DEFAULT_CONTEXT: ThemeContextValue = {
  theme: 'system',
  resolvedTheme: undefined,
  systemTheme: undefined,
  setTheme: () => {},
};

export const useTheme = (): ThemeContextValue => useContext(ThemeContext) ?? DEFAULT_CONTEXT;
