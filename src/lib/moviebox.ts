// MovieBox API Pro client — deployed on Vercel (faisaljs/Moviebox-API)
export const MOVIEBOX_API_BASE = 'https://rain-moviebox-api.vercel.app';

export interface MovieBoxSearchItem {
  name: string;
  poster_url?: string;
  slug: string;
  subject_id: string;
}

export interface MovieBoxStreamSource {
  resolution: number | null;
  format: string;
  url: string;
  size?: string;
  duration?: number;
  codec?: string;
}

export interface MovieBoxStreamResponse {
  subject_id: string;
  se: number;
  ep: number;
  has_resource: boolean;
  sources: MovieBoxStreamSource[];
  hls: Array<string | { url?: string }>;
  dash: Array<string | { url?: string }>;
}

export async function searchMovieBox(query: string): Promise<MovieBoxSearchItem[]> {
  if (!query.trim()) return [];
  const res = await fetch(`${MOVIEBOX_API_BASE}/search?q=${encodeURIComponent(query.trim())}`);
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data?.items) ? data.items : [];
}

export async function getMovieBoxDirectStreams(
  title: string,
  type: 'movie' | 'series',
  season = 1,
  episode = 1
): Promise<MovieBoxStreamSource[]> {
  const items = await searchMovieBox(title);
  if (!items.length) return [];

  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const target = norm(title);
  const match = items.find((i) => norm(i.name) === target) || items[0];

  const se = type === 'series' ? season : 0;
  const ep = type === 'series' ? episode : 0;
  const url = `${MOVIEBOX_API_BASE}/api/stream/${encodeURIComponent(match.subject_id)}?detail_path=${encodeURIComponent(match.slug)}&se=${se}&ep=${ep}`;

  const res = await fetch(url);
  if (!res.ok) return [];
  const data: MovieBoxStreamResponse = await res.json();

  // Filter out short trailer/promo clips (< 120s)
  return (data.sources || []).filter((s) => !s.duration || s.duration >= 120);
}
