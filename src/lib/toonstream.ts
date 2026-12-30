import { MediaType } from '../types/media';

interface ToonStreamIndex {
  movies: Record<string, string[]>;
  series: Record<string, Record<string, string[]>>;
}

export interface ToonStreamServer {
  id: string;
  label: string;
  url: string;
  source: 'toonstream';
}

let indexPromise: Promise<ToonStreamIndex | null> | null = null;

function norm(s: string): string {
  return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function hostLabel(url: string): string {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    if (h.includes('streamruby')) return 'StreamRuby';
    if (h.includes('abyss')) return 'Abyss';
    if (h.includes('filesforever')) return 'FilesForever';
    if (h.includes('vidmoly')) return 'Vidmoly';
    if (h.includes('upns')) return 'UPNShare';
    if (h.includes('gdmirror')) return 'GDMirror';
    if (h.includes('raretoons')) return 'RareToons';
    if (h.includes('ravok')) return 'Ravok';
    return h.split('.')[0].toUpperCase();
  } catch {
    return 'Mirror';
  }
}

export async function loadToonStreamIndex(): Promise<ToonStreamIndex | null> {
  if (!indexPromise) {
    indexPromise = fetch('/data/toonstream-index.json')
      .then((res) => (res.ok ? (res.json() as Promise<ToonStreamIndex>) : null))
      .catch(() => null);
  }
  return indexPromise;
}

export async function findToonStreamServers(
  title: string,
  type: MediaType,
  season = 1,
  episode = 1
): Promise<ToonStreamServer[]> {
  const index = await loadToonStreamIndex();
  if (!index || !title) return [];

  const target = norm(title);
  if (!target) return [];

  const bucket = type === 'series' ? index.series : index.movies;
  let matchedKey = bucket[target] ? target : '';

  // Fuzzy fallback: match substring if exact normalized title misses (e.g. "Naruto Shippuden (Hindi)")
  if (!matchedKey) {
    const keys = Object.keys(bucket);
    matchedKey =
      keys.find((k) => k === target) ||
      keys.find((k) => k.startsWith(target + ' ') || target.startsWith(k + ' ')) ||
      keys.find((k) => k.includes(target) && target.length >= 5) ||
      '';
  }

  if (!matchedKey) return [];

  const rawUrls: string[] =
    type === 'series'
      ? (index.series[matchedKey]?.[`${season}:${episode}`] || [])
      : (index.movies[matchedKey] || []);

  // Deduplicate and prefer known reliable hosts first (StreamRuby & Abyss beat FilesForever/Streamhg)
  const priority = (u: string) => {
    if (u.includes('streamruby')) return 0;
    if (u.includes('abyss')) return 1;
    if (u.includes('vidmoly')) return 2;
    if (u.includes('upns')) return 3;
    if (u.includes('gdmirror')) return 4;
    if (u.includes('filesforever')) return 9; // often redirects to Streamhg which ISPs reset
    return 5;
  };

  const unique = Array.from(new Set(rawUrls)).sort((a, b) => priority(a) - priority(b));

  return unique.slice(0, 6).map((url, idx) => ({
    id: `ts-${idx}-${hostLabel(url).toLowerCase()}`,
    label: `TS · ${hostLabel(url)}${idx > 0 ? ` ${idx + 1}` : ''}`,
    url,
    source: 'toonstream' as const,
  }));
}
