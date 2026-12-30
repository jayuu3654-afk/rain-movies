import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Play,
  Settings,
  Subtitles,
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
  const [customUrl, setCustomUrl] = useState('');
  const [activeUrl, setActiveUrl] = useState<string>(state.stream?.url || '');
  const [copied, setCopied] = useState(false);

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

  if (activeUrl) {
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

  // Honest browser playback hand-off when no Debrid/HTTPS URL is present
  return (
    <div className="min-h-screen bg-black px-5 py-24 flex items-center justify-center">
      <div className="w-full max-w-2xl rounded-3xl glass-strong p-6 sm:p-8 shadow-2xl">
        <button
          onClick={() => navigate(`/title/${mediaType}/${id}`)}
          className="inline-flex items-center gap-1.5 text-[13px] text-white/60 hover:text-white mb-5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Streams
        </button>

        <h1 className="text-2xl font-bold text-white tracking-tight">
          {detail?.name || 'Ready to Watch'}
        </h1>
        {stream && (
          <p className="mt-1.5 text-[13px] text-white/55 break-all">{stream.filename}</p>
        )}

        <div className="mt-6 rounded-2xl bg-white/[0.05] border border-white/10 p-4 text-[13.5px] leading-relaxed text-white/75">
          <p className="font-semibold text-white mb-1">
            Direct Web Playback Needs an HTTPS Stream (or Debrid Key)
          </p>
          <p className="text-white/60">
            Browsers cannot directly connect to raw BitTorrent swarms without a bridge.
            Use one of the instant options below — 100% real playback:
          </p>
        </div>

        {/* One-click free external options */}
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

        {/* Direct Debrid / MP4 / M3U8 input */}
        <div className="mt-7 border-t border-white/10 pt-6">
          <label className="flex items-center gap-2 text-[13px] font-medium text-white mb-2">
            <Link2 className="h-4 w-4 text-[#2997FF]" />
            Or play any direct HTTPS / HLS (`.m3u8`) / `.mp4` link inside Rain Player:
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
              Add Real-Debrid / TorBox Key
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
