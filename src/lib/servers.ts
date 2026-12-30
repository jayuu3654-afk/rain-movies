import { MediaType } from '../types/media';
import { findToonStreamServers } from './toonstream';

export interface UnifiedServer {
  id: string;
  label: string;
  url: string;
  source: 'toonstream' | 'global';
  tag: string; // Short badge: HINDI, HD, MULTI, BACKUP
  rank: number; // Lower = higher reliability priority
  status?: 'checking' | 'online' | 'slow';
  latencyMs?: number;
}

// Verified live global embed servers (dead 000ERR domains removed after live testing).
// Works for ALL Movies, Series, K-Dramas, Bollywood, Anime & International titles via IMDb ID.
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
        id: 'vidlink',
        label: 'VidLink',
        url: `https://vidlink.pro/tv/${id}/${season}/${episode}`,
        source: 'global',
        tag: 'HD',
        rank: 10,
      },
      {
        id: 'autoembed',
        label: 'AutoEmbed',
        url: `https://autoembed.pro/embed/tv/${id}/${season}/${episode}`,
        source: 'global',
        tag: 'MULTI',
        rank: 11,
      },
      {
        id: 'nontongo',
        label: 'NontonGo',
        url: `https://www.nontongo.win/embed/tv/${id}/${season}/${episode}`,
        source: 'global',
        tag: 'GLOBAL',
        rank: 12,
      },
      {
        id: '2embed',
        label: '2Embed',
        url: `https://www.2embed.cc/embedtv/${id}&s=${season}&e=${episode}`,
        source: 'global',
        tag: 'MULTI',
        rank: 13,
      },
      {
        id: 'multiembed',
        label: 'SuperEmbed',
        url: `https://multiembed.mov/?video_id=${id}&s=${season}&e=${episode}`,
        source: 'global',
        tag: 'BACKUP',
        rank: 14,
      },
    ];
  }

  return [
    {
      id: 'vidlink',
      label: 'VidLink',
      url: `https://vidlink.pro/movie/${id}`,
      source: 'global',
      tag: 'HD',
      rank: 10,
    },
    {
      id: 'autoembed',
      label: 'AutoEmbed',
      url: `https://autoembed.pro/embed/movie/${id}`,
      source: 'global',
      tag: 'MULTI',
      rank: 11,
    },
    {
      id: 'nontongo',
      label: 'NontonGo',
      url: `https://www.nontongo.win/embed/movie/${id}`,
      source: 'global',
      tag: 'GLOBAL',
      rank: 12,
    },
    {
      id: '2embed',
      label: '2Embed',
      url: `https://www.2embed.cc/embed/${id}`,
      source: 'global',
      tag: 'MULTI',
      rank: 13,
    },
    {
      id: 'multiembed',
      label: 'SuperEmbed',
      url: `https://multiembed.mov/?video_id=${id}`,
      source: 'global',
      tag: 'BACKUP',
      rank: 14,
    },
  ];
}

function toonStreamRank(url: string): number {
  if (url.includes('streamruby')) return 1;
  if (url.includes('abyss')) return 2;
  if (url.includes('vidmoly')) return 3;
  if (url.includes('upns')) return 4;
  if (url.includes('gdmirror')) return 5;
  if (url.includes('filesforever')) return 99; // often redirects to Streamhg which ISPs reset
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
    tag: t.url.includes('filesforever') ? 'BACKUP' : 'HINDI',
    rank: toonStreamRank(t.url),
  }));

  const combined = [...tsList, ...globalList];
  combined.sort((a, b) => a.rank - b.rank);
  return combined;
}
