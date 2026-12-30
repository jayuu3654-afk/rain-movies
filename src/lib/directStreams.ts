import { MediaType } from '../types/media';

export type DirectSourceKind = 'stremio-addon' | 'json-extractor';

export interface DirectSourceConfig {
  id: string;
  name: string;
  kind: DirectSourceKind;
  /**
   * For 'stremio-addon': base URL or manifest.json URL (e.g. https://mediafusion.elfhosted.com)
   * For 'json-extractor': URL template with {type}, {imdbId}, {season}, {episode}
   */
  url: string;
  enabled: boolean;
  builtIn?: boolean;
  note?: string;
}

export interface DirectStreamItem {
  id: string;
  sourceId: string;
  sourceName: string;
  title: string;
  url: string;
  kind: 'hls' | 'mp4' | 'https' | 'magnet';
  quality: string;
  size?: string;
  isDirectPlayable: boolean;
  headers?: Record<string, string>;
}

const STORAGE_KEY = 'rain_direct_sources_v1';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;

export const DEFAULT_DIRECT_SOURCES: DirectSourceConfig[] = [
  {
    id: 'mediafusion-public',
    name: 'MediaFusion (Public)',
    kind: 'stremio-addon',
    url: 'https://mediafusion.elfhosted.com',
    enabled: true,
    builtIn: true,
    note: 'Live public Stremio addon (returns direct URLs when available, plus P2P/magnet fallbacks).',
  },
];

export const SOURCE_PRESETS: Array<{ label: string; kind: DirectSourceKind; placeholder: string; hint: string }> = [
  {
    label: 'WebStreamr Fork / AIOStreams',
    kind: 'stremio-addon',
    placeholder: 'https://your-webstreamr-or-aiostreams.domain/manifest.json',
    hint: 'Supports any Stremio HTTP addon URL (hjelev/webstreamr, WebStreamrMBG, AIOStreams, MediaFusion).',
  },
  {
    label: 'TMDB-Embed-API / StreamProvider',
    kind: 'json-extractor',
    placeholder: 'https://your-extractor.domain/api/stream/{type}/{imdbId}?s={season}&e={episode}',
    hint: 'Placeholders: {type} (movie|tv), {imdbId}, {season}, {episode}. Auto-detects .m3u8/.mp4 links.',
  },
];

export function loadDirectSources(): DirectSourceConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DIRECT_SOURCES;
    const parsed = JSON.parse(raw) as DirectSourceConfig[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_DIRECT_SOURCES;
    return parsed;
  } catch {
    return DEFAULT_DIRECT_SOURCES;
  }
}

export function saveDirectSources(sources: DirectSourceConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sources));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeAddonBaseUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .replace(/\/manifest\.json\/?$/i, '')
    .replace(/\/+$/, '');
}

function detectStreamKind(url: string): DirectStreamItem['kind'] {
  const lower = url.toLowerCase();
  if (lower.startsWith('magnet:')) return 'magnet';
  if (lower.includes('.m3u8')) return 'hls';
  if (lower.includes('.mp4') || lower.includes('.webm')) return 'mp4';
  return 'https';
}

function detectQuality(text: string): string {
  const t = text.toUpperCase();
  if (t.includes('2160P') || t.includes('4K') || t.includes('UHD')) return '4K';
  if (t.includes('1080P') || t.includes('FHD')) return '1080p';
  if (t.includes('720P') || t.includes('HD')) return '720p';
  if (t.includes('480P') || t.includes('SD')) return '480p';
  return 'AUTO';
}

function detectSize(text: string): string | undefined {
  const m = text.match(/(\d+(?:\.\d+)?\s?(?:GB|MB))/i);
  return m ? m[1] : undefined;
}

async function fetchJsonWithFallback(targetUrl: string, timeoutMs = 12000): Promise<unknown> {
  const candidates: string[] = [targetUrl];

  if (SUPABASE_URL) {
    candidates.push(
      `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/stream-proxy?url=${encodeURIComponent(targetUrl)}`
    );
  }

  let lastErr: unknown = null;
  for (const url of candidates) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        lastErr = new Error(`HTTP ${res.status}`);
        continue;
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
    } finally {
      window.clearTimeout(timer);
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Request failed');
}

function extractUrlsFromUnknown(
  node: unknown,
  source: DirectSourceConfig,
  results: DirectStreamItem[],
  depth = 0
): void {
  if (depth > 5 || results.length >= 25 || node == null) return;

  if (typeof node === 'string') {
    const trimmed = node.trim();
    if (
      /^https?:\/\//i.test(trimmed) &&
      (trimmed.includes('.m3u8') || trimmed.includes('.mp4') || trimmed.includes('.webm'))
    ) {
      const kind = detectStreamKind(trimmed);
      results.push({
        id: `${source.id}-${results.length}-${trimmed.slice(-10)}`,
        sourceId: source.id,
        sourceName: source.name,
        title: trimmed.split('/').pop()?.split('?')[0] || source.name,
        url: trimmed,
        kind,
        quality: detectQuality(trimmed),
        isDirectPlayable: kind !== 'magnet',
      });
    }
    return;
  }

  if (Array.isArray(node)) {
    for (const item of node) extractUrlsFromUnknown(item, source, results, depth + 1);
    return;
  }

  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    const candidateUrl =
      typeof obj.url === 'string'
        ? obj.url
        : typeof obj.file === 'string'
        ? obj.file
        : typeof obj.stream === 'string'
        ? obj.stream
        : typeof obj.src === 'string'
        ? obj.src
        : '';

    if (candidateUrl && /^https?:\/\//i.test(candidateUrl)) {
      const rawLabel = String(obj.title || obj.name || obj.label || obj.quality || source.name)
        .replace(/\n+/g, ' · ')
        .trim();
      const kind = detectStreamKind(candidateUrl);
      const headers =
        obj.headers && typeof obj.headers === 'object'
          ? (obj.headers as Record<string, string>)
          : undefined;
      results.push({
        id: `${source.id}-${results.length}-${candidateUrl.slice(-10)}`,
        sourceId: source.id,
        sourceName: source.name,
        title: rawLabel || source.name,
        url: candidateUrl,
        kind,
        quality: detectQuality(`${rawLabel} ${candidateUrl}`),
        size: detectSize(rawLabel),
        isDirectPlayable: kind !== 'magnet',
        headers,
      });
      return;
    }

    for (const value of Object.values(obj)) {
      extractUrlsFromUnknown(value, source, results, depth + 1);
    }
  }
}

async function fetchFromStremioAddon(
  source: DirectSourceConfig,
  type: MediaType,
  imdbId: string,
  season: number,
  episode: number
): Promise<DirectStreamItem[]> {
  const base = normalizeAddonBaseUrl(source.url);
  const targetId = type === 'series' ? `${imdbId}:${season}:${episode}` : imdbId;
  const endpoint = `${base}/stream/${type}/${encodeURIComponent(targetId)}.json`;

  const data = (await fetchJsonWithFallback(endpoint)) as {
    streams?: Array<{
      name?: string;
      title?: string;
      description?: string;
      url?: string;
      infoHash?: string;
      behaviorHints?: { proxyHeaders?: { request?: Record<string, string> } };
    }>;
  };

  const streams = data.streams || [];
  const items: DirectStreamItem[] = [];

  for (let i = 0; i < streams.length; i++) {
    const s = streams[i];
    const label = [s.name, s.title || s.description].filter(Boolean).join(' · ').replace(/\n+/g, ' ');
    if (s.url && /^https?:\/\//i.test(s.url)) {
      const kind = detectStreamKind(s.url);
      items.push({
        id: `${source.id}-direct-${i}`,
        sourceId: source.id,
        sourceName: source.name,
        title: label || `${source.name} Direct Stream`,
        url: s.url,
        kind,
        quality: detectQuality(label),
        size: detectSize(label),
        isDirectPlayable: true,
        headers: s.behaviorHints?.proxyHeaders?.request,
      });
    } else if (s.infoHash) {
      const magnet = `magnet:?xt=urn:btih:${s.infoHash}&dn=${encodeURIComponent(label || imdbId)}`;
      items.push({
        id: `${source.id}-mag-${i}`,
        sourceId: source.id,
        sourceName: source.name,
        title: label || `${source.name} Magnet`,
        url: magnet,
        kind: 'magnet',
        quality: detectQuality(label),
        size: detectSize(label),
        isDirectPlayable: false,
      });
    }
  }

  return items;
}

async function fetchFromJsonExtractor(
  source: DirectSourceConfig,
  type: MediaType,
  imdbId: string,
  season: number,
  episode: number
): Promise<DirectStreamItem[]> {
  const endpoint = source.url
    .replace(/\{type\}/g, type === 'series' ? 'tv' : 'movie')
    .replace(/\{imdbId\}/g, encodeURIComponent(imdbId))
    .replace(/\{id\}/g, encodeURIComponent(imdbId))
    .replace(/\{season\}/g, String(season))
    .replace(/\{episode\}/g, String(episode));

  const data = await fetchJsonWithFallback(endpoint);
  const items: DirectStreamItem[] = [];
  extractUrlsFromUnknown(data, source, items);
  return items;
}

export interface DirectFetchResult {
  streams: DirectStreamItem[];
  sourceStatuses: Array<{ id: string; name: string; ok: boolean; count: number; error?: string }>;
}

export async function fetchAllDirectStreams(
  sources: DirectSourceConfig[],
  type: MediaType,
  imdbId: string,
  season = 1,
  episode = 1
): Promise<DirectFetchResult> {
  const active = sources.filter((s) => s.enabled && s.url.trim());
  const settled = await Promise.all(
    active.map(async (source) => {
      try {
        const items =
          source.kind === 'stremio-addon'
            ? await fetchFromStremioAddon(source, type, imdbId, season, episode)
            : await fetchFromJsonExtractor(source, type, imdbId, season, episode);
        return { source, items, ok: true, error: undefined };
      } catch (err) {
        return {
          source,
          items: [] as DirectStreamItem[],
          ok: false,
          error: err instanceof Error ? err.message : 'Failed',
        };
      }
    })
  );

  const all: DirectStreamItem[] = [];
  const seen = new Set<string>();
  const sourceStatuses: DirectFetchResult['sourceStatuses'] = [];

  for (const res of settled) {
    sourceStatuses.push({
      id: res.source.id,
      name: res.source.name,
      ok: res.ok,
      count: res.items.length,
      error: res.error,
    });
    for (const item of res.items) {
      if (!seen.has(item.url)) {
        seen.add(item.url);
        all.push(item);
      }
    }
  }

  // Always float direct browser-playable HLS/MP4/HTTPS links above magnet fallbacks
  all.sort((a, b) => Number(b.isDirectPlayable) - Number(a.isDirectPlayable));

  return { streams: all, sourceStatuses };
}
