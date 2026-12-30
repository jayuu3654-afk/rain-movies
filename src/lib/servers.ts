import { MediaType } from '../types/media';
import { findToonStreamServers } from './toonstream';

export interface UnifiedServer {
  id: string;
  label: string;
  url: string;
  source: 'toonstream' | 'global';
  tag: string; // Short badge: HINDI, VERIFIED, HD, MULTI, BACKUP
  rank: number; // Lower = higher reliability priority
  status?: 'checking' | 'online' | 'slow';
  latencyMs?: number;
}

// Live-audited global embed servers across Movies, Bollywood/Hindi, Series/K-Drama & Anime:
// - autoembed.pro: 4/4 HTTP 200 (Movie, Hindi, Series, Anime), XFO: none
// - nontongo.win:  HTTP 200, XFO: ALLOWALL (real Jawan & Interstellar verified)
// - vidlink.pro:   HTTP 200 on Movies/Hindi (returns 500 on some TV/Anime IMDb IDs -> ranked behind AutoEmbed for series)
// - 2embed.cc:     Fallback backup
// Removed multiembed.mov (XFO: SAMEORIGIN + Cloudflare challenge blocks iframe).
export function buildVerifiedGlobalServers(
  type: MediaType,
  imdbId: string,
  season = 1,
  episode = 1
): UnifiedServer[] {
  const id = encodeURIComponent(imdbId);

  if (type === 'series') {
    return [
      {
        id: 'autoembed',
        label: 'AutoEmbed',
        url: `https://autoembed.pro/embed/tv/${id}/${season}/${episode}`,
        source: 'global',
        tag: 'VERIFIED',
        rank: 10,
      },
      {
        id: 'nontongo',
        label: 'NontonGo',
        url: `https://www.nontongo.win/embed/tv/${id}/${season}/${episode}`,
        source: 'global',
        tag: 'GLOBAL',
        rank: 11,
      },
      {
        id: 'vidlink',
        label: 'VidLink',
        url: `https://vidlink.pro/tv/${id}/${season}/${episode}`,
        source: 'global',
        tag: 'HD',
        rank: 15,
      },
      {
        id: '2embed',
        label: '2Embed',
        url: `https://www.2embed.cc/embedtv/${id}&s=${season}&e=${episode}`,
        source: 'global',
        tag: 'BACKUP',
        rank: 20,
      },
    ];
  }

  return [
    {
      id: 'autoembed',
      label: 'AutoEmbed',
      url: `https://autoembed.pro/embed/movie/${id}`,
      source: 'global',
      tag: 'VERIFIED',
      rank: 10,
    },
    {
      id: 'nontongo',
      label: 'NontonGo',
      url: `https://www.nontongo.win/embed/movie/${id}`,
      source: 'global',
      tag: 'GLOBAL',
      rank: 11,
    },
    {
      id: 'vidlink',
      label: 'VidLink',
      url: `https://vidlink.pro/movie/${id}`,
      source: 'global',
      tag: 'HD',
      rank: 12,
    },
    {
      id: '2embed',
      label: '2Embed',
      url: `https://www.2embed.cc/embed/${id}`,
      source: 'global',
      tag: 'BACKUP',
      rank: 20,
    },
  ];
}

function toonStreamRank(url: string): number {
  if (url.includes('abyss')) return 1; // Verified 200 OK, XFO: none, 1080p multi-audio
  if (url.includes('vidmoly')) return 2;
  if (url.includes('upns')) return 3;
  if (url.includes('gdmirror')) return 4;
  if (url.includes('raretoons')) return 5;
  if (url.includes('filesforever')) return 90; // often redirects to Streamhg which ISPs reset
  if (url.includes('streamruby')) return 99; // XFO: SAMEORIGIN blocks iframe
  return 6;
}

export async function buildUnifiedServers(
  title: string | undefined,
  type: MediaType,
  imdbId: string,
  season = 1,
  episode = 1
): Promise<UnifiedServer[]> {
  const globalList = buildVerifiedGlobalServers(type, imdbId, season, episode);
  const tsRaw = title ? await findToonStreamServers(title, type, season, episode) : [];

  const tsList: UnifiedServer[] = tsRaw.map((t) => ({
    id: t.id,
    label: t.label.replace(/^TS\s*·\s*/, ''),
    url: t.url,
    source: 'toonstream',
    tag:
      t.url.includes('filesforever') || t.url.includes('streamruby')
        ? 'BACKUP'
        : 'HINDI',
    rank: toonStreamRank(t.url),
  }));

  const combined = [...tsList, ...globalList];
  combined.sort((a, b) => a.rank - b.rank);
  return combined;
}
