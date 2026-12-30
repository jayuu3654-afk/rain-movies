import { UserSettings, WatchHistoryItem, WatchlistItem } from '../types/media';
import { DEFAULT_SETTINGS } from './constants';
import { supabase } from './supabase';

const KEYS = {
  watchlist: 'rain_movies_watchlist_v1',
  history: 'rain_movies_history_v1',
  settings: 'rain_movies_settings_v1',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

async function getCurrentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

// ── Settings ─────────────────────────────────────────────────────────────────
export async function loadSettings(): Promise<UserSettings> {
  const local = { ...DEFAULT_SETTINGS, ...readLocal<Partial<UserSettings>>(KEYS.settings, {}) };
  const userId = await getCurrentUserId();
  if (!supabase || !userId) return local;

  const { data } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (!data) return local;

  const merged: UserSettings = {
    providers: Array.isArray(data.providers) ? data.providers : local.providers,
    languages: Array.isArray(data.languages) ? data.languages : local.languages,
    qualityFilters: Array.isArray(data.quality_filters) ? data.quality_filters : local.qualityFilters,
    sortBy: data.sort_by || local.sortBy,
    preferredSubtitleLang: data.preferred_subtitle_lang || local.preferredSubtitleLang,
    debridProvider: data.debrid_provider || local.debridProvider,
    debridApiKey: data.debrid_api_key || local.debridApiKey,
    tmdbApiKey: data.tmdb_api_key || local.tmdbApiKey,
  };
  writeLocal(KEYS.settings, merged);
  return merged;
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  writeLocal(KEYS.settings, settings);
  const userId = await getCurrentUserId();
  if (!supabase || !userId) return;

  await supabase.from('user_settings').upsert({
    user_id: userId,
    providers: settings.providers,
    languages: settings.languages,
    quality_filters: settings.qualityFilters,
    sort_by: settings.sortBy,
    preferred_subtitle_lang: settings.preferredSubtitleLang,
    debrid_provider: settings.debridProvider,
    debrid_api_key: settings.debridApiKey,
    tmdb_api_key: settings.tmdbApiKey || '',
    updated_at: new Date().toISOString(),
  });
}

// ── Watchlist ────────────────────────────────────────────────────────────────
export async function loadWatchlist(): Promise<WatchlistItem[]> {
  const local = readLocal<WatchlistItem[]>(KEYS.watchlist, []);
  const userId = await getCurrentUserId();
  if (!supabase || !userId) return local;

  const { data } = await supabase
    .from('watchlist')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (!data) return local;
  const items = data as WatchlistItem[];
  writeLocal(KEYS.watchlist, items);
  return items;
}

export async function toggleWatchlistItem(item: Omit<WatchlistItem, 'created_at'>): Promise<{ added: boolean; items: WatchlistItem[] }> {
  const current = readLocal<WatchlistItem[]>(KEYS.watchlist, []);
  const exists = current.some((x) => x.imdb_id === item.imdb_id);
  const userId = await getCurrentUserId();

  let updated: WatchlistItem[];
  if (exists) {
    updated = current.filter((x) => x.imdb_id !== item.imdb_id);
    if (supabase && userId) {
      await supabase.from('watchlist').delete().eq('user_id', userId).eq('imdb_id', item.imdb_id);
    }
  } else {
    const newItem: WatchlistItem = { ...item, created_at: new Date().toISOString() };
    updated = [newItem, ...current];
    if (supabase && userId) {
      await supabase.from('watchlist').upsert({
        user_id: userId,
        ...newItem,
      });
    }
  }
  writeLocal(KEYS.watchlist, updated);
  return { added: !exists, items: updated };
}

// ── Watch History ────────────────────────────────────────────────────────────
export async function loadWatchHistory(): Promise<WatchHistoryItem[]> {
  const local = readLocal<WatchHistoryItem[]>(KEYS.history, []);
  const userId = await getCurrentUserId();
  if (!supabase || !userId) return local;

  const { data } = await supabase
    .from('watch_history')
    .select('*')
    .eq('user_id', userId)
    .order('last_watched_at', { ascending: false })
    .limit(30);

  if (!data) return local;
  const items = data as WatchHistoryItem[];
  writeLocal(KEYS.history, items);
  return items;
}

export async function upsertWatchHistory(entry: Omit<WatchHistoryItem, 'last_watched_at'>): Promise<void> {
  const now = new Date().toISOString();
  const full: WatchHistoryItem = { ...entry, last_watched_at: now };
  const current = readLocal<WatchHistoryItem[]>(KEYS.history, []);
  const updated = [full, ...current.filter((x) => x.imdb_id !== entry.imdb_id)].slice(0, 30);
  writeLocal(KEYS.history, updated);

  const userId = await getCurrentUserId();
  if (!supabase || !userId) return;

  await supabase.from('watch_history').upsert({
    user_id: userId,
    ...full,
  });
}

export async function clearWatchHistory(): Promise<void> {
  writeLocal(KEYS.history, []);
  const userId = await getCurrentUserId();
  if (!supabase || !userId) return;
  await supabase.from('watch_history').delete().eq('user_id', userId);
}
