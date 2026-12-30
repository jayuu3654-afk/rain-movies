import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { DEFAULT_SETTINGS } from '../lib/constants';
import {
  loadSettings,
  loadWatchHistory,
  loadWatchlist,
  saveSettings,
  toggleWatchlistItem,
  upsertWatchHistory,
} from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { MediaSummary, UserSettings, WatchHistoryItem, WatchlistItem } from '../types/media';

interface AppContextValue {
  user: User | null;
  settings: UserSettings;
  watchlist: WatchlistItem[];
  history: WatchHistoryItem[];
  searchOpen: boolean;
  authOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  setAuthOpen: (open: boolean) => void;
  updateSettings: (next: UserSettings) => Promise<void>;
  toggleWatchlist: (item: MediaSummary) => Promise<boolean>;
  isInWatchlist: (imdbId: string) => boolean;
  saveProgress: (entry: Omit<WatchHistoryItem, 'last_watched_at'>) => Promise<void>;
  refreshUserData: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const refreshUserData = useCallback(async () => {
    const [s, w, h] = await Promise.all([loadSettings(), loadWatchlist(), loadWatchHistory()]);
    setSettings(s);
    setWatchlist(w);
    setHistory(h);
  }, []);

  useEffect(() => {
    refreshUserData();

    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      refreshUserData();
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [refreshUserData]);

  // Global Cmd+K / Ctrl+K shortcut for instant search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setAuthOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const updateSettings = useCallback(async (next: UserSettings) => {
    setSettings(next);
    await saveSettings(next);
  }, []);

  const toggleWatchlist = useCallback(async (item: MediaSummary) => {
    const res = await toggleWatchlistItem({
      imdb_id: item.id,
      media_type: item.type,
      title: item.name,
      poster: item.poster,
      background: item.background,
      year: item.year,
      rating: item.imdbRating,
      genres: item.genres,
    });
    setWatchlist(res.items);
    return res.added;
  }, []);

  const isInWatchlist = useCallback(
    (imdbId: string) => watchlist.some((w) => w.imdb_id === imdbId),
    [watchlist]
  );

  const saveProgress = useCallback(async (entry: Omit<WatchHistoryItem, 'last_watched_at'>) => {
    await upsertWatchHistory(entry);
    const h = await loadWatchHistory();
    setHistory(h);
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        settings,
        watchlist,
        history,
        searchOpen,
        authOpen,
        setSearchOpen,
        setAuthOpen,
        updateSettings,
        toggleWatchlist,
        isInWatchlist,
        saveProgress,
        refreshUserData,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
