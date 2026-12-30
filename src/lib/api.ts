import {
  MediaDetail,
  MediaSummary,
  MediaType,
  ParsedStream,
  RawTorrentioStream,
  SubtitleItem,
  UserSettings,
} from '../types/media';
import { getInternationalLanguage } from './international';
import { SUBTITLE_LANG_MAP } from './constants';
import { parseTorrentioStream } from './streamParser';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const CUSTOM_PROXY = import.meta.env.VITE_PROXY_URL as string | undefined;

type ServiceName = 'cinemeta' | 'torrentio' | 'opensubtitles';

const DIRECT_BASE: Record<ServiceName, string> = {
  cinemeta: 'https://v3-cinemeta.strem.io',
  torrentio: 'https://torrentio.strem.fun',
  opensubtitles: 'https://opensubtitles-v3.strem.io',
};

const responseCache = new Map<string, { data: unknown; expires: number }>();

function buildProxyUrl(service: ServiceName, path: string): string[] {
  const candidates: string[] = [];

  if (CUSTOM_PROXY) {
    candidates.push(`${CUSTOM_PROXY.replace(/\/$/, '')}?service=${service}&path=${encodeURIComponent(path)}`);
  }

  if (SUPABASE_URL) {
    candidates.push(
      `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/torrentio-proxy?service=${service}&path=${encodeURIComponent(path)}`
    );
  }

  // In local Vite dev server, use the built-in proxy first to eliminate CORS
  if (import.meta.env.DEV) {
    candidates.push(`/api/${service}${path}`);
  }

  // Direct CORS-friendly public fallback
  candidates.push(`${DIRECT_BASE[service]}${path}`);

  return candidates;
}

async function fetchJSON<T>(service: ServiceName, path: string, ttlMs = 120_000): Promise<T> {
  const cacheKey = `${service}:${path}`;
  const cached = responseCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return cached.data as T;
  }

  const urls = buildProxyUrl(service, path);
  let lastError: unknown = null;

  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 14000);
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeout);
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status} from ${url}`);
        continue;
      }
      const data = (await res.json()) as T;
      responseCache.set(cacheKey, { data, expires: Date.now() + ttlMs });
      return data;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to fetch data');
}

function normalizeMeta(raw: Record<string, unknown>, fallbackType: MediaType = 'movie'): MediaSummary {
  const releaseInfo = String(raw.releaseInfo || raw.year || '');
  return {
    id: String(raw.id || ''),
    type: raw.type === 'series' ? 'series' : raw.type === 'movie' ? 'movie' : fallbackType,
    name: String(raw.name || 'Untitled'),
    poster: typeof raw.poster === 'string' ? raw.poster : undefined,
    background: typeof raw.background === 'string' ? raw.background : undefined,
    logo: typeof raw.logo === 'string' ? raw.logo : undefined,
    description: typeof raw.description === 'string' ? raw.description : undefined,
    releaseInfo,
    year: releaseInfo.split(/[–-]/)[0]?.trim() || '',
    imdbRating: raw.imdbRating ? String(raw.imdbRating) : undefined,
    runtime: typeof raw.runtime === 'string' ? raw.runtime : undefined,
    genres: Array.isArray(raw.genres) ? (raw.genres as string[]) : [],
    cast: Array.isArray(raw.cast) ? (raw.cast as string[]) : [],
    director: Array.isArray(raw.director) ? (raw.director as string[]) : [],
    country: typeof raw.country === 'string' ? raw.country : undefined,
  };
}

export async function getCatalog(
  type: MediaType,
  catalog: 'top' | 'imdbRating' | 'year' = 'top',
  options?: { genre?: string; skip?: number }
): Promise<MediaSummary[]> {
  const extras: string[] = [];
  if (options?.genre && options.genre !== 'All') {
    extras.push(`genre=${encodeURIComponent(options.genre)}`);
  }
  if (options?.skip && options.skip > 0) {
    extras.push(`skip=${options.skip}`);
  }
  const extraPath = extras.length > 0 ? `/${extras.join('&')}` : '';
  const path = `/catalog/${type}/${catalog}${extraPath}.json`;
  const data = await fetchJSON<{ metas?: Record<string, unknown>[] }>('cinemeta', path, 300_000);
  return (data.metas || [])
    .map((m) => normalizeMeta(m, type))
    .filter((m) => Boolean(m.id && m.name));
}

export async function searchCatalog(query: string, type?: MediaType): Promise<MediaSummary[]> {
  const q = query.trim();
  if (!q) return [];
  const encoded = encodeURIComponent(q);

  if (type) {
    const data = await fetchJSON<{ metas?: Record<string, unknown>[] }>(
      'cinemeta',
      `/catalog/${type}/top/search=${encoded}.json`,
      120_000
    );
    return (data.metas || []).map((m) => normalizeMeta(m, type));
  }

  const [movies, series] = await Promise.allSettled([
    fetchJSON<{ metas?: Record<string, unknown>[] }>(
      'cinemeta',
      `/catalog/movie/top/search=${encoded}.json`,
      120_000
    ),
    fetchJSON<{ metas?: Record<string, unknown>[] }>(
      'cinemeta',
      `/catalog/series/top/search=${encoded}.json`,
      120_000
    ),
  ]);

  const combined: MediaSummary[] = [];
  const seen = new Set<string>();

  if (movies.status === 'fulfilled') {
    for (const m of movies.value.metas || []) {
      const item = normalizeMeta(m, 'movie');
      if (item.id && !seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
  }
  if (series.status === 'fulfilled') {
    for (const s of series.value.metas || []) {
      const item = normalizeMeta(s, 'series');
      if (item.id && !seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
  }
  return combined;
}

export async function getMediaDetail(type: MediaType, imdbId: string): Promise<MediaDetail> {
  const data = await fetchJSON<{ meta?: Record<string, unknown> }>(
    'cinemeta',
    `/meta/${type}/${encodeURIComponent(imdbId)}.json`,
    600_000
  );
  if (!data.meta) throw new Error('Title metadata not found');
  const base = normalizeMeta(data.meta, type);
  const rawVideos = Array.isArray(data.meta.videos) ? (data.meta.videos as Record<string, unknown>[]) : [];

  return {
    ...base,
    awards: typeof data.meta.awards === 'string' ? data.meta.awards : undefined,
    writer: Array.isArray(data.meta.writer) ? (data.meta.writer as string[]) : undefined,
    trailers: Array.isArray(data.meta.trailers)
      ? (data.meta.trailers as Array<{ source: string; type: string }>)
      : undefined,
    videos: rawVideos
      .map((v) => ({
        id: String(v.id || ''),
        title: typeof v.title === 'string' ? v.title : undefined,
        name: typeof v.name === 'string' ? v.name : undefined,
        season: Number(v.season ?? 0),
        episode: Number(v.episode ?? v.number ?? 0),
        overview: typeof v.overview === 'string' ? v.overview : undefined,
        description: typeof v.description === 'string' ? v.description : undefined,
        thumbnail: typeof v.thumbnail === 'string' ? v.thumbnail : undefined,
        released: typeof v.released === 'string' ? v.released : undefined,
      }))
      .filter((v) => v.season > 0 && v.episode > 0)
      .sort((a, b) => a.season - b.season || a.episode - b.episode),
  };
}

export function buildTorrentioConfigSegment(settings: UserSettings): string {
  const parts: string[] = [];

  if (settings.providers.length > 0) {
    parts.push(`providers=${settings.providers.join(',')}`);
  }

  if (settings.sortBy) {
    parts.push(`sort=${settings.sortBy}`);
  }

  if (settings.qualityFilters.length > 0) {
    parts.push(`qualityfilter=${settings.qualityFilters.join(',')}`);
  }

  const langs = settings.languages.filter((l) => l && l !== 'all');
  if (langs.length > 0) {
    parts.push(`language=${langs.join(',')}`);
  }

  if (settings.debridProvider !== 'none' && settings.debridApiKey.trim()) {
    parts.push(`${settings.debridProvider}=${encodeURIComponent(settings.debridApiKey.trim())}`);
  }

  return parts.join('|');
}

export async function getTorrentioStreams(
  type: MediaType,
  imdbId: string,
  settings: UserSettings,
  season?: number,
  episode?: number
): Promise<ParsedStream[]> {
  const config = buildTorrentioConfigSegment(settings);
  const targetId =
    type === 'series' && season && episode ? `${imdbId}:${season}:${episode}` : imdbId;
  const path = config
    ? `/${config}/stream/${type}/${targetId}.json`
    : `/stream/${type}/${targetId}.json`;

  const data = await fetchJSON<{ streams?: RawTorrentioStream[] }>('torrentio', path, 90_000);
  const list = data.streams || [];
  return list.map((s, idx) => parseTorrentioStream(s, idx, imdbId, type));
}

export async function getSubtitles(
  type: MediaType,
  imdbId: string,
  season?: number,
  episode?: number
): Promise<SubtitleItem[]> {
  const targetId =
    type === 'series' && season && episode ? `${imdbId}:${season}:${episode}` : imdbId;
  const data = await fetchJSON<{ subtitles?: Array<{ id?: string; url?: string; lang?: string }> }>(
    'opensubtitles',
    `/subtitles/${type}/${targetId}.json`,
    300_000
  );

  return (data.subtitles || [])
    .filter((s) => Boolean(s.url))
    .map((s, idx) => {
      const lang = (s.lang || 'unknown').toLowerCase();
      return {
        id: s.id || `${lang}-${idx}`,
        url: String(s.url),
        lang,
        langLabel: SUBTITLE_LANG_MAP[lang] || lang.toUpperCase(),
      };
    });
}

// ── International / Multi-Language Discovery ─────────────────────────────────
// Works out-of-the-box with ZERO API key using curated real IMDb IDs fetched
// live from Cinemeta, AND upgrades seamlessly to infinite TMDB /discover when
// a free TMDB API key is saved in Settings or VITE_TMDB_API_KEY.
export async function getInternationalTitles(
  langCode: string,
  type: MediaType,
  tmdbApiKey?: string,
  page = 1
): Promise<{ items: MediaSummary[]; source: 'tmdb' | 'curated'; hasMore: boolean }> {
  const key = (tmdbApiKey || (import.meta.env.VITE_TMDB_API_KEY as string | undefined) || '').trim();

  if (key) {
    try {
      const endpoint = type === 'series' ? 'tv' : 'movie';
      const discoverUrl = `https://api.themoviedb.org/3/discover/${endpoint}?api_key=${encodeURIComponent(
        key
      )}&with_original_language=${encodeURIComponent(langCode)}&sort_by=popularity.desc&page=${page}`;
      const res = await fetch(discoverUrl);
      if (res.ok) {
        const json = (await res.json()) as {
          results?: Array<Record<string, unknown>>;
          total_pages?: number;
        };
        const results = (json.results || []).slice(0, 18);

        // Resolve real IMDb IDs so Torrentio streams work on every international title
        const resolved = await Promise.all(
          results.map(async (r) => {
            const tmdbId = r.id;
            try {
              const extRes = await fetch(
                `https://api.themoviedb.org/3/${endpoint}/${tmdbId}/external_ids?api_key=${encodeURIComponent(key)}`
              );
              const ext = extRes.ok ? ((await extRes.json()) as { imdb_id?: string }) : {};
              if (!ext.imdb_id) return null;
              const release = String(r.release_date || r.first_air_date || '');
              return {
                id: ext.imdb_id,
                type,
                name: String(r.title || r.name || 'Untitled'),
                poster: r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : undefined,
                background: r.backdrop_path
                  ? `https://image.tmdb.org/t/p/original${r.backdrop_path}`
                  : undefined,
                description: typeof r.overview === 'string' ? r.overview : undefined,
                releaseInfo: release,
                year: release.slice(0, 4),
                imdbRating: r.vote_average ? Number(r.vote_average).toFixed(1) : undefined,
              } as MediaSummary;
            } catch {
              return null;
            }
          })
        );

        const valid = resolved.filter((x): x is MediaSummary => x !== null);
        if (valid.length > 0) {
          return {
            items: valid,
            source: 'tmdb',
            hasMore: page < (json.total_pages || 1),
          };
        }
      }
    } catch {
      // Gracefully fall back to curated Cinemeta IDs below
    }
  }

  // Zero-key curated international catalog fetched live from Cinemeta
  const lang = getInternationalLanguage(langCode);
  const ids = type === 'series' ? lang.curatedSeries : lang.curatedMovies;
  const uniqueIds = Array.from(new Set(ids));
  const settled = await Promise.allSettled(uniqueIds.map((id) => getMediaDetail(type, id)));
  const items = settled
    .filter((s): s is PromiseFulfilledResult<MediaDetail> => s.status === 'fulfilled')
    .map((s) => s.value);

  return { items, source: 'curated', hasMore: false };
}
