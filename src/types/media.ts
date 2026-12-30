export type MediaType = 'movie' | 'series';

export interface MediaSummary {
  id: string; // IMDb ID (tt...)
  type: MediaType;
  name: string;
  poster?: string;
  background?: string;
  logo?: string;
  description?: string;
  releaseInfo?: string;
  year?: string;
  imdbRating?: string;
  runtime?: string;
  genres?: string[];
  cast?: string[];
  director?: string[];
  country?: string;
}

export interface Episode {
  id: string; // e.g. tt0944947:1:1
  title?: string;
  name?: string;
  season: number;
  episode: number;
  overview?: string;
  description?: string;
  thumbnail?: string;
  released?: string;
}

export interface MediaDetail extends MediaSummary {
  videos?: Episode[];
  awards?: string;
  writer?: string[];
  dvdRelease?: string;
  trailers?: Array<{ source: string; type: string }>;
}

export interface RawTorrentioStream {
  name?: string;
  title?: string;
  description?: string;
  infoHash?: string;
  fileIdx?: number;
  url?: string;
  behaviorHints?: {
    bingeGroup?: string;
    filename?: string;
    videoSize?: number;
  };
  sources?: string[];
}

export interface ParsedStream {
  id: string;
  rawName: string;
  rawTitle: string;
  filename: string;
  provider: string;
  resolution: '4K' | '1080p' | '720p' | '480p' | 'CAM' | 'Unknown';
  resolutionRank: number;
  quality: string; // WEB-DL, BluRay, REMUX, etc.
  hdr: string[]; // DV, HDR10+, HDR10, HDR
  codec: string; // HEVC, x265, x264, AV1
  audio: string; // Atmos, TrueHD, DD+, 5.1, etc.
  seeders: number;
  sizeText: string;
  sizeBytes: number;
  languages: string[]; // Human-readable language labels
  isMultiAudio: boolean;
  isCached: boolean; // Debrid cached indicator ([RD+], [TB+], etc.)
  debridTag?: string;
  infoHash?: string;
  fileIdx?: number;
  url?: string; // Direct HTTPS stream URL (if Debrid configured)
  magnetUrl?: string;
  stremioUrl?: string;
  vlcUrl?: string;
}

export interface SubtitleItem {
  id: string;
  url: string;
  lang: string;
  langLabel: string;
  format?: string;
}

export type DebridProvider =
  | 'none'
  | 'realdebrid'
  | 'torbox'
  | 'alldebrid'
  | 'premiumize'
  | 'debridlink';

export interface UserSettings {
  providers: string[];
  languages: string[]; // 'all' or Torrentio language codes
  qualityFilters: string[];
  sortBy: 'qualityseeders' | 'seeders' | 'qualitysize' | 'size';
  preferredSubtitleLang: string;
  debridProvider: DebridProvider;
  debridApiKey: string;
  tmdbApiKey?: string;
}

export interface WatchlistItem {
  imdb_id: string;
  media_type: MediaType;
  title: string;
  poster?: string;
  background?: string;
  year?: string;
  rating?: string;
  genres?: string[];
  created_at: string;
}

export interface WatchHistoryItem {
  imdb_id: string;
  media_type: MediaType;
  season?: number;
  episode?: number;
  title: string;
  episode_title?: string;
  poster?: string;
  background?: string;
  stream_url?: string;
  progress_seconds: number;
  duration_seconds: number;
  last_watched_at: string;
}
