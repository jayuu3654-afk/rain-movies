import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Play,
  Server,
  Settings,
  Subtitles,
  Tv2,
} from 'lucide-react';
import { getMediaDetail, getSubtitles } from '../lib/api';
import { Episode, MediaDetail, MediaType, ParsedStream, SubtitleItem } from '../types/media';
import { VideoPlayer } from '../components/VideoPlayer';
import { useApp } from '../context/AppContext';

interface LocationState {
  detail?: MediaDetail;
  stream?: ParsedStream;
  episode?: Episode | null;
}

interface EmbedServer {
  id: string;
  label: string;
  url: string;
}

function buildEmbedServers(
  type: MediaType,
  imdbId: string,
  season = 1,
  episode = 1
): EmbedServer[] {
  if (type === 'series') {
    return [
      {
        id: 'vidsrc-xyz',
        label: 'Server 1 · VidSrc',
        url: `https://vidsrc.xyz/embed/tv?imdb=${encodeURIComponent(imdbId)}&s=${season}&e=${episode}`,
      },
      {
        id: 'vidsrc-icu',
        label: 'Server 2 · VidSrc ICU',
        url: `https://vidsrc.icu/embed/tv/${encodeURIComponent(imdbId)}/${season}/${episode}`,
      },
      {
        id: '2embed',
        label: 'Server 3 · 2Embed',
        url: `https://www.2embed.cc/embedtv/${encodeURIComponent(imdbId)}&s=${season}&e=${episode}`,
      },
      {
        id: 'multiembed',
        label: 'Server 4 · SuperEmbed',
        url: `https://multiembed.mov/?video_id=${encodeURIComponent(imdbId)}&s=${season}&e=${episode}`,
      },
      {
        id: 'vidlink',
        label: 'Server 5 · VidLink',
        url: `https://vidlink.pro/tv/${encodeURIComponent(imdbId)}/${season}/${episode}`,
      },
    ];
  }

  return [
    {
      id: 'vidsrc-xyz',
      label: 'Server 1 · VidSrc',
      url: `https://vidsrc.xyz/embed/movie?imdb=${encodeURIComponent(imdbId)}`,
    },
    {
      id: 'vidsrc-icu',
      label: 'Server 2 · VidSrc ICU',
      url: `https://vidsrc.icu/embed/movie/${encodeURIComponent(imdbId)}`,
    },
    {
      id: '2embed',
      label: 'Server 3 · 2Embed',
      url: `https://www.2embed.cc/embed/${encodeURIComponent(imdbId)}`,
    },
    {
      id: 'multiembed',
      label: 'Server 4 · SuperEmbed',
      url: `https://multiembed.mov/?video_id=${encodeURIComponent(imdbId)}`,
    },
    {
      id: 'vidlink',
      label: 'Server 5 · VidLink',
      url: `https://vidlink.pro/movie/${encodeURIComponent(imdbId)}`,
    },
  ];
}

export const WatchPage: React.FC = () => {
  const { type, id } = useParams<{ type: MediaType; id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { history, saveProgress } = useApp();

  const mediaType: MediaType = type === 'series' ? 'series' : 'movie';
  const state = (location.state || {}) as LocationState;

  const [detail, setDetail] = useState<MediaDetail | null>(state.detail || null);
  const [stream] = useState<ParsedStream | null>(state.stream || null);
  const [episode] = useState<Episode | null>(state.episode || null);
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([]);

  const [mode, setMode] = useState<'embed' | 'direct'>(state.stream?.url ? 'direct' : 'embed');
  const [activeServerId, setActiveServerId] = useState<string>('vidsrc-xyz');
  const [customUrl, setCustomUrl] = useState('');
  const [activeUrl, setActiveUrl] = useState<string>(state.stream?.url || '');
  const [copied, setCopied] = useState(false);

  const season = episode?.season || 1;
  const epNum = episode?.episode || 1;

  const servers = useMemo(
    () => (id ? buildEmbedServers(mediaType, id, season, epNum) : []),
    [mediaType, id, season, epNum]
  );

  const activeServer = servers.find((s) => s.id === activeServerId) || servers[0];

  useEffect(() => {
    if (!detail && id) {
      getMediaDetail(mediaType, id).then(setDetail).catch(() => {});
    }
  }, [detail, id, mediaType]);

  useEffect(() => {
    if (!id) return;
    getSubtitles(mediaType, id, episode?.season, episode?.episode)
      .then(setSubtitles)
      .catch(() => setSubtitles([]));
  }, [mediaType, id, episode]);

  const savedEntry = history.find((h) => h.imdb_id === id);

  const handleProgress = (seconds: number, duration: number) => {
    if (!detail || !id) return;
    saveProgress({
      imdb_id: id,
      media_type: mediaType,
      season: episode?.season,
      episode: episode?.episode,
      title: detail.name,
      episode_title: episode?.title || episode?.name,
      poster: detail.poster,
      background: detail.background,
      stream_url: activeUrl,
      progress_seconds: seconds,
      duration_seconds: duration,
    });
  };

  // Custom HTML5/HLS.js Apple-style player when direct/Debrid HTTPS URL is active
  if (mode === 'direct' && activeUrl) {
    return (
      <VideoPlayer
        src={activeUrl}
        title={detail?.name || 'Rain Movies'}
        subtitle={
          episode
            ? `S${episode.season} E${episode.episode} · ${episode.title || episode.name || ''}`
            : stream?.filename
        }
        poster={detail?.background || detail?.poster}
        initialTime={savedEntry?.progress_seconds || 0}
        subtitles={subtitles}
        onBack={() => navigate(`/title/${mediaType}/${id}`)}
        onProgress={handleProgress}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      {/* Apple frosted top bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/80 px-4 sm:px-6 py-3 backdrop-blur-2xl">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => navigate(`/title/${mediaType}/${id}`)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full glass text-white hover:bg-white/20 transition"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-[15px] sm:text-[16px] font-semibold text-white">
              {detail?.name || 'Loading...'}
            </h1>
            <p className="truncate text-[12px] text-white/55">
              {mediaType === 'series'
                ? `Season ${season} · Episode ${epNum}${episode?.title ? ` — ${episode.title}` : ''}`
                : stream?.filename || 'Instant Free Web Player'}
            </p>
          </div>
        </div>

        {/* Mode toggle */}
        <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1 border border-white/10">
          <button
            onClick={() => setMode('embed')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
              mode === 'embed' ? 'bg-white text-black' : 'text-white/70 hover:text-white'
            }`}
          >
            <Tv2 className="h-3.5 w-3.5" />
            Web Player (Free)
          </button>
          <button
            onClick={() => setMode('direct')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
              mode === 'direct' ? 'bg-white text-black' : 'text-white/70 hover:text-white'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Torrentio / Debrid
          </button>
        </div>
      </header>

      {mode === 'embed' && activeServer ? (
        <main className="flex flex-1 flex-col">
          {/* Server switcher strip */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-white/[0.08] bg-[#09090c] px-4 sm:px-6 py-2.5">
            <span className="inline-flex items-center gap-1.5 shrink-0 text-[11.5px] font-medium text-white/45 mr-1">
              <Server className="h-3.5 w-3.5" />
              Servers:
            </span>
            {servers.map((srv) => (
              <button
                key={srv.id}
                onClick={() => setActiveServerId(srv.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                  srv.id === activeServer.id
                    ? 'bg-[#2997FF] text-white'
                    : 'bg-white/[0.06] text-white/70 border border-white/[0.08] hover:bg-white/[0.14] hover:text-white'
                }`}
              >
                {srv.label}
              </button>
            ))}
          </div>

          {/* Full-width embedded player */}
          <div className="relative flex-1 bg-black min-h-[70vh]">
            <iframe
              key={activeServer.url}
              src={activeServer.url}
              title={`${detail?.name || 'Video'} — ${activeServer.label}`}
              allowFullScreen
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="origin"
              className="h-[calc(100vh-145px)] min-h-[480px] w-full border-0 bg-black"
            />
          </div>

          {/* Bottom quick Torrentio bar */}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#09090c] px-4 sm:px-6 py-3 text-[12px] text-white/60">
            <div className="flex items-center gap-2">
              <Subtitles className="h-3.5 w-3.5 text-white/45" />
              <span>{subtitles.length} OpenSubtitles tracks found</span>
              <span className="hidden sm:inline text-white/25">·</span>
              <span className="hidden sm:inline text-white/45">
                If a server buffers or shows ads, try another server above.
              </span>
            </div>

            {stream && (
              <div className="flex flex-wrap items-center gap-2">
                {stream.stremioUrl && (
                  <a
                    href={stream.stremioUrl}
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-3 py-1 text-white/85 hover:bg-white/15"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Stremio
                  </a>
                )}
                {stream.vlcUrl && (
                  <a
                    href={stream.vlcUrl}
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-3 py-1 text-white/85 hover:bg-white/15"
                  >
                    VLC
                  </a>
                )}
                {stream.magnetUrl && (
                  <button
                    onClick={async () => {
                      await navigator.clipboard.writeText(stream.magnetUrl || '');
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-3 py-1 text-white/85 hover:bg-white/15"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Magnet'}
                  </button>
                )}
              </div>
            )}
          </footer>
        </main>
      ) : (
        <main className="flex flex-1 items-center justify-center px-5 py-14">
          <div className="w-full max-w-2xl rounded-3xl glass-strong p-6 sm:p-8 shadow-2xl">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Torrentio / Debrid Direct Playback
            </h2>
            {stream && (
              <p className="mt-1.5 text-[13px] text-white/55 break-all">{stream.filename}</p>
            )}

            <p className="mt-4 text-[13.5px] leading-relaxed text-white/65">
              For free instant browser playback without any API key, switch back to{' '}
              <button
                onClick={() => setMode('embed')}
                className="font-semibold text-[#2997FF] hover:underline"
              >
                Web Player (Free)
              </button>
              . To play raw Torrentio magnet streams, use one of these options:
            </p>

            {stream && (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {stream.stremioUrl && (
                  <a
                    href={stream.stremioUrl}
                    className="flex items-center justify-center gap-2 rounded-full bg-white py-2.5 text-[13px] font-semibold text-black hover:bg-white/90 transition"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open in Stremio
                  </a>
                )}
                {stream.vlcUrl && (
                  <a
                    href={stream.vlcUrl}
                    className="flex items-center justify-center gap-2 rounded-full bg-white/10 border border-white/15 py-2.5 text-[13px] font-medium text-white hover:bg-white/20 transition"
                  >
                    <Play className="h-4 w-4" />
                    Open in VLC
                  </a>
                )}
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(stream.magnetUrl || stream.infoHash || '');
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  }}
                  className="flex items-center justify-center gap-2 rounded-full bg-white/10 border border-white/15 py-2.5 text-[13px] font-medium text-white hover:bg-white/20 transition"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied!' : 'Copy Magnet'}
                </button>
              </div>
            )}

            <div className="mt-7 border-t border-white/10 pt-6">
              <label className="flex items-center gap-2 text-[13px] font-medium text-white mb-2">
                <Link2 className="h-4 w-4 text-[#2997FF]" />
                Direct HTTPS / HLS (.m3u8) / .mp4 link:
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://example.com/movie.m3u8 or .mp4"
                  className="flex-1 rounded-full bg-white/[0.07] border border-white/10 px-4 py-2.5 text-[13.5px] text-white placeholder:text-white/30 outline-none focus:border-white/30"
                />
                <button
                  disabled={!customUrl.trim()}
                  onClick={() => setActiveUrl(customUrl.trim())}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2997FF] px-6 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#1f88f0] disabled:opacity-45 transition"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Play Now
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-white/50">
                <span className="inline-flex items-center gap-1.5">
                  <Subtitles className="h-3.5 w-3.5" />
                  {subtitles.length} OpenSubtitles tracks ready across all languages
                </span>
                <Link to="/settings" className="inline-flex items-center gap-1 text-[#2997FF] hover:underline">
                  <Settings className="h-3.5 w-3.5" />
                  Add Debrid Key (Real-Debrid / TorBox)
                </Link>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
};
