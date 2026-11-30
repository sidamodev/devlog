'use client';

import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'devlog:recent-searches';
const MAX_RECENT_SEARCHES = 6;
const EMPTY_SEARCHES: string[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedParsed: string[] = EMPTY_SEARCHES;

const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

const readSnapshot = (): string[] => {
  if (typeof window === 'undefined') return EMPTY_SEARCHES;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY_SEARCHES;
  }

  if (raw === cachedRaw) {
    return cachedParsed;
  }

  cachedRaw = raw;
  if (!raw) {
    cachedParsed = EMPTY_SEARCHES;
    return cachedParsed;
  }

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedParsed = parsed
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, MAX_RECENT_SEARCHES);
      return cachedParsed;
    }
  } catch {
    // ignore malformed storage
  }

  cachedParsed = EMPTY_SEARCHES;
  return cachedParsed;
};

const writeRecentSearches = (next: string[]) => {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedParsed = next;

  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // ignore storage write failures
  }

  notifyListeners();
};

const subscribe = (callback: () => void) => {
  listeners.add(callback);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      callback();
    }
  };

  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', handleStorage);
  };
};

export const useRecentSearches = () => {
  const recentSearches = useSyncExternalStore(subscribe, readSnapshot, () => EMPTY_SEARCHES);

  const addRecentSearch = useCallback((rawTerm: string) => {
    const term = rawTerm.trim();
    if (term.length < 2) return;

    const current = readSnapshot();
    const lowered = term.toLowerCase();
    const next = [term, ...current.filter((item) => item.toLowerCase() !== lowered)].slice(0, MAX_RECENT_SEARCHES);
    writeRecentSearches(next);
  }, []);

  const removeRecentSearch = useCallback((term: string) => {
    const current = readSnapshot();
    const next = current.filter((item) => item !== term);
    writeRecentSearches(next);
  }, []);

  const clearRecentSearches = useCallback(() => {
    writeRecentSearches(EMPTY_SEARCHES);
  }, []);

  return {
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
  };
};
