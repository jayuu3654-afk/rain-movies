import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Link2,
  MoreVertical,
  Play,
  Settings,
  Shield,
  ShieldAlert,
  Subtitles,
  Tv,
  Tv2,
} from 'lucide-react';
import { getCatalog, getMediaDetail, getSubtitles } from '../lib/api';
import { buildUnifiedServers, buildVerifiedGlobalServers, UnifiedServer } from '../lib/servers';
import { Episode, MediaDetail, MediaSummary, MediaType, ParsedStream, SubtitleItem } from '../types/media';
import { VideoPlayer } from '../components/VideoPlayer';
import { MediaCard } from '../components/MediaCard';
import { DirectStreamsPanel } from '../components/DirectStreamsPanel';
import { useApp } from '../context/AppContext';

interface LocationState {
  detail?: MediaDetail;
  stream?: ParsedStream;
  episode?: Episode | null;
}

// Fast parallel reachability/latency probe using no-cors fetch.
// Resolves as soon as TCP/TLS+HTTP headers respond; rejects/times out if unreachable.
async function probeServer(url: string, timeoutMs = 4500): Promise<{ ok: boolean; latencyMs: number }> {
  const start = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetch(url, { mode: 'no-cors', signal: controller.signal, cache: 'no-store' });
    return { ok: true, latencyMs: Math.round(performance.now() - start) };
  } catch {
    return { ok: false, latencyMs: timeoutMs };
  } finally {
    window.clearTimeout(timer);
  }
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
  const [activeEpisode, setActiveEpisode] = useState<Episode | null>(state.episode || null);
  const [selectedSeason, setSelectedSeason] = useState<number>(state.episode?.season || 1);
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([]);
  const [recommendations, setRecommendations] = useState<MediaSummary[]>([]);

  const [mode, setMode] = useState<'embed' | 'direct'>(state.stream?.url ? 'direct' : 'embed');
  // Persist Shield mode in localStorage (default Strict = ON so it never resets when changing movie/episode)
  const [shieldOn, setShieldOn] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rain_movies_shield_strict');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('rain_movies_shield_strict', String(shieldOn));
    } catch {
      // ignore storage errors
    }
  }, [shieldOn]);
  const season = activeEpisode?.season || selectedSeason || 1;
  const epNum = activeEpisode?.episode || 1;

  // Initialize immediately with NontonGo/Global servers so there is ZERO flash of the Debrid/Torrentio screen
  const [servers, setServers] = useState<UnifiedServer[]>(() =>
    id ? buildVerifiedGlobalServers(mediaType, id, season, epNum) : []
  );
  const [activeServerId, setActiveServerId] = useState<string>('nontongo');
  const [probing, setProbing] = useState(false);
  const [serverMenuOpen, setServerMenuOpen] = useState(false);

  const [customUrl, setCustomUrl] = useState('');
  const [activeUrl, setActiveUrl] = useState<string>(state.stream?.url || '');
  const [copied, setCopied] = useState(false);

  // Load title metadata if navigated directly
  useEffect(() => {
    if (!id) return;
    let active = true;
    getMediaDetail(mediaType, id)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        if (mediaType === 'series' && res.videos && res.videos.length > 0 && !activeEpisode) {
          setActiveEpisode(res.videos[0]);
          setSelectedSeason(res.videos[0].season);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id, mediaType]);

  // Load subtitles for current episode/movie
  useEffect(() => {
    if (!id) return;
    getSubtitles(mediaType, id, season, epNum)
      .then(setSubtitles)
      .catch(() => setSubtitles([]));
  }, [mediaType, id, season, epNum]);

  // Load YouTube-style "Up Next / Similar" recommendations
  useEffect(() => {
    const genre = detail?.genres?.[0];
    let active = true;
    getCatalog(mediaType, 'top', genre ? { genre } : undefined)
      .then((list) => {
        if (!active) return;
        setRecommendations(list.filter((x) => x.id !== id).slice(0, 12));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [detail?.genres?.[0], mediaType, id]);

  // Unified server engine (Verified ToonStream Hindi/Multi-Audio + Verified Live Global)
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setProbing(true);

    const run = async () => {
      const unified = (await buildUnifiedServers(detail?.name, mediaType, id, season, epNum)).map(
        (s) => ({ ...s, status: 'checking' as const })
      );

      if (cancelled) return;
      setServers(unified);
      if (unified.length > 0) {
        setActiveServerId((prev) =>
          unified.some((s) => s.id === prev) ? prev : unified[0].id
        );
      }

      const results = await Promise.all(
        unified.map(async (srv) => {
          const res = await probeServer(srv.url, 4000);
          return {
            ...srv,
            status: res.ok ? ('online' as const) : ('slow' as const),
            latencyMs: res.latencyMs,
          };
        })
      );

      if (cancelled) return;
      results.sort((a, b) => {
        if (a.status === 'online' && b.status !== 'online') return -1;
        if (b.status === 'online' && a.status !== 'online') return 1;
        if (a.rank !== b.rank) return a.rank - b.rank;
        return (a.latencyMs || 9999) - (b.latencyMs || 9999);
      });
      setServers(results);
      if (results.length > 0) {
        setActiveServerId(results[0].id);
      }
      setProbing(false);
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [id, mediaType, detail?.name, season, epNum]);

  const seasons = useMemo(() => {
    if (!detail?.videos) return [];
    return Array.from(new Set(detail.videos.map((v) => v.season))).sort((a, b) => a - b);
  }, [detail]);

  const seasonEpisodes = useMemo(() => {
    if (!detail?.videos) return [];
    return detail.videos.filter((v) => v.season === selectedSeason);
  }, [detail, selectedSeason]);

  const activeServer = servers.find((s) => s.id === activeServerId) || servers[0];
  const savedEntry = history.find((h) => h.imdb_id === id);

  const handleProgress = (seconds: number, duration: number) => {
    if (!detail || !id) return;
    saveProgress({
      imdb_id: id,
      media_type: mediaType,
      season: activeEpisode?.season,
      episode: activeEpisode?.episode,
      title: detail.name,
      episode_title: activeEpisode?.title || activeEpisode?.name,
      poster: detail.poster,
      background: detail.background,
      stream_url: activeUrl,
      progress_seconds: seconds,
      duration_seconds: duration,
    });
  };

  if (mode === 'direct' && activeUrl) {
    return (
      <VideoPlayer
        src={activeUrl}
        title={detail?.name || 'Rain Movies'}
        subtitle={
          activeEpisode
            ? `S${activeEpisode.season} E${activeEpisode.episode} · ${activeEpisode.title || activeEpisode.name || ''}`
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
    <div className="min-h-screen bg-black text-white">
      {/* Apple frosted top bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/85 px-4 sm:px-6 py-3 backdrop-blur-2xl">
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
                ? `Season ${season} · Episode ${epNum}${activeEpisode?.title ? ` — ${activeEpisode.title}` : ''}`
                : stream?.filename || 'Instant Web Player'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-Dot Server Selector Menu */}
          {mode === 'embed' && activeServer && (
            <div className="relative">
              <button
                onClick={() => setServerMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/15 px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-white/[0.15] transition"
                aria-label="Select server"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    probing
                      ? 'bg-amber-400 animate-pulse'
                      : activeServer.status === 'online'
                      ? 'bg-emerald-400'
                      : 'bg-white/40'
                  }`}
                />
                <span className="max-w-[130px] truncate">{activeServer.label}</span>
                <MoreVertical className="h-3.5 w-3.5 text-white/70" />
              </button>

              {serverMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setServerMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-11 z-50 w-72 overflow-hidden rounded-2xl glass-strong shadow-2xl border border-white/15">
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                      <span className="text-[12px] font-semibold text-white">
                        {probing ? 'Testing Servers...' : `Servers (${servers.length})`}
                      </span>
                      <span className="text-[11px] text-white/45">Auto-ranked</span>
                    </div>
                    <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
                      {servers.map((srv) => {
                        const active = srv.id === activeServer.id;
                        return (
                          <button
                            key={srv.id}
                            onClick={() => {
                              setActiveServerId(srv.id);
                              setServerMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition ${
                              active
                                ? 'bg-[#2997FF]/25 text-white border border-[#2997FF]/40'
                                : 'text-white/80 hover:bg-white/[0.08] border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  srv.status === 'online'
                                    ? 'bg-emerald-400'
                                    : srv.status === 'slow'
                                    ? 'bg-white/25'
                                    : 'bg-amber-400 animate-pulse'
                                }`}
                              />
                              <span className="truncate font-medium">{srv.label}</span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                                  srv.tag === 'HINDI'
                                    ? 'bg-cyan-500/20 text-cyan-200'
                                    : srv.tag === 'BACKUP'
                                    ? 'bg-white/10 text-white/45'
                                    : 'bg-white/15 text-white/75'
                                }`}
                              >
                                {srv.tag}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {srv.status === 'online' && srv.latencyMs ? (
                                <span className="text-[10.5px] text-white/40 tabular-nums">
                                  {srv.latencyMs}ms
                                </span>
                              ) : null}
                              {active && <Check className="h-3.5 w-3.5 text-[#2997FF]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Ad-Guard / Redirect Blocker Shield */}
          <button
            onClick={() => setShieldOn((prev) => !prev)}
            title={
              shieldOn
                ? 'Strict Shield ON (applies to next load/server without interrupting playback)'
                : 'Smart Mode ON (full compatibility — click for Strict popup blocking on next load)'
            }
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition border ${
              shieldOn
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35 hover:bg-emerald-500/30'
                : 'bg-white/[0.08] text-white/80 border-white/15 hover:bg-white/[0.15]'
            }`}
          >
            {shieldOn ? <Shield className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
            {shieldOn ? 'Shield: Strict' : 'Shield: Smart'}
          </button>

          {/* Mode toggle */}
          <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1 border border-white/10">
            <button
              onClick={() => setMode('embed')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12px] font-medium transition ${
                mode === 'embed' ? 'bg-white text-black' : 'text-white/70 hover:text-white'
              }`}
            >
              <Tv2 className="h-3.5 w-3.5" />
              Player
            </button>
            <button
              onClick={() => setMode('direct')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12px] font-medium transition ${
                mode === 'direct' ? 'bg-white text-black' : 'text-white/70 hover:text-white'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              Torrentio
            </button>
          </div>
        </div>
      </header>

      {mode === 'embed' ? (
        <main className="mx-auto w-full max-w-[1440px]">
          {/* Player iframe — key excludes shieldOn so toggling Shield never restarts the movie */}
          <div className="relative w-full bg-black aspect-video max-h-[82vh]">
            {activeServer ? (
              <iframe
                key={activeServer.url}
                src={activeServer.url}
                title={`${detail?.name || 'Video'} — ${activeServer.label}`}
                allowFullScreen
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen; accelerometer; gyroscope; clipboard-write"
                referrerPolicy="origin-when-cross-origin"
                sandbox={
                  shieldOn
                    ? 'allow-scripts allow-same-origin allow-presentation allow-forms'
                    : undefined
                }
                className="h-full w-full border-0 bg-black"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-black text-white/60 text-sm">
                Loading player...
              </div>
            )}
          </div>

          {/* Status & Quick Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#09090c] px-4 sm:px-6 py-3 text-[12px] text-white/60">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-emerald-400 font-medium">
                {shieldOn ? '🛡️ Strict sandbox ON (popups blocked)' : '⚡ Smart mode (best playback compatibility)'}
              </span>
              <span className="text-white/25">·</span>
              <span className="inline-flex items-center gap-1">
                <Subtitles className="h-3.5 w-3.5" />
                {subtitles.length} OpenSubtitles ready
              </span>
              <span className="hidden md:inline text-white/25">·</span>
              <span className="hidden md:inline text-white/45">
                Getting popups? Switch to <strong>Shield: Strict</strong>. Video blocked? Switch to <strong>Shield: Smart</strong>.
              </span>
            </div>

            <div className="flex items-center gap-2">
              {servers.length > 1 && (
                <button
                  onClick={() => {
                    const idx = servers.findIndex((s) => s.id === activeServer.id);
                    const next = servers[(idx + 1) % servers.length];
                    if (next) setActiveServerId(next.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#2997FF]/20 border border-[#2997FF]/35 px-3 py-1 text-[#7cc1ff] font-medium hover:bg-[#2997FF]/30 transition"
                >
                  Next Server →
                </button>
              )}
              {stream && (
                <>
                  {stream.stremioUrl && (
                    <a href={stream.stremioUrl} className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-3 py-1 text-white/85 hover:bg-white/15">
                      <ExternalLink className="h-3 w-3" /> Stremio
                    </a>
                  )}
                  {stream.vlcUrl && (
                    <a href={stream.vlcUrl} className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-3 py-1 text-white/85 hover:bg-white/15">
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
                </>
              )}
            </div>
          </div>

          {/* Standalone Reverse-Engineered Direct Streams & Extractors (separate from existing servers) */}
          {id && (
            <DirectStreamsPanel
              mediaType={mediaType}
              imdbId={id}
              season={season}
              episode={epNum}
              onPlayDirect={(url) => {
                setActiveUrl(url);
                setMode('direct');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {/* BELOW PLAYER: Season & Episode Picker (Series) */}
          <div className="px-4 sm:px-6 lg:px-10 py-8 space-y-12">
            {mediaType === 'series' && seasons.length > 0 && (
              <section className="rounded-3xl glass p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-2">
                    <Tv className="h-4 w-4 text-[#2997FF]" />
                    <h2 className="text-[18px] font-semibold text-white">Seasons & Episodes</h2>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {seasons.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedSeason(s)}
                        className={`shrink-0 rounded-full px-4 py-1.5 text-[12px] font-medium transition ${
                          selectedSeason === s
                            ? 'bg-white text-black'
                            : 'bg-white/[0.07] text-white/70 hover:bg-white/[0.15]'
                        }`}
                      >
                        Season {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto pr-1">
                  {seasonEpisodes.map((ep) => {
                    const isCurrent = ep.season === season && ep.episode === epNum;
                    return (
                      <button
                        key={ep.id}
                        onClick={() => {
                          setActiveEpisode(ep);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`flex gap-3 rounded-2xl p-2.5 text-left transition border ${
                          isCurrent
                            ? 'bg-[#2997FF]/20 border-[#2997FF]/50'
                            : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.09]'
                        }`}
                      >
                        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-white/[0.06]">
                          {ep.thumbnail ? (
                            <img src={ep.thumbnail} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[11px] text-white/45">
                              S{ep.season}E{ep.episode}
                            </div>
                          )}
                          {isCurrent && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <Play className="h-4 w-4 fill-white text-white" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-[#2997FF]">
                            EP {ep.episode} {isCurrent ? '· Playing' : ''}
                          </p>
                          <p className="truncate text-[13px] font-medium text-white">
                            {ep.title || ep.name || `Episode ${ep.episode}`}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* BELOW PLAYER: YouTube-style Up Next / Similar Titles */}
            {recommendations.length > 0 && (
              <section>
                <div className="mb-5">
                  <h2 className="text-[20px] font-semibold tracking-tight text-white">
                    More Like This
                  </h2>
                  <p className="text-[13px] text-white/45">
                    Recommended {mediaType === 'series' ? 'series' : 'movies'} based on {detail?.genres?.[0] || 'trending'}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                  {recommendations.map((item) => (
                    <MediaCard key={`${item.type}-${item.id}`} item={item} />
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>
      ) : (
        <main className="flex min-h-[80vh] items-center justify-center px-5 py-14">
          <div className="w-full max-w-2xl rounded-3xl glass-strong p-6 sm:p-8 shadow-2xl">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Torrentio / Debrid Direct Playback
            </h2>
            {stream && (
              <p className="mt-1.5 text-[13px] text-white/55 break-all">{stream.filename}</p>
            )}
            <p className="mt-4 text-[13.5px] leading-relaxed text-white/65">
              For instant free browser playback with Ad-Guard Shield, switch back to{' '}
              <button onClick={() => setMode('embed')} className="font-semibold text-[#2997FF] hover:underline">
                Player
              </button>
              . Or open this raw Torrentio magnet in:
            </p>
            {stream && (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {stream.stremioUrl && (
                  <a href={stream.stremioUrl} className="flex items-center justify-center gap-2 rounded-full bg-white py-2.5 text-[13px] font-semibold text-black hover:bg-white/90 transition">
                    <ExternalLink className="h-4 w-4" /> Open in Stremio
                  </a>
                )}
                {stream.vlcUrl && (
                  <a href={stream.vlcUrl} className="flex items-center justify-center gap-2 rounded-full bg-white/10 border border-white/15 py-2.5 text-[13px] font-medium text-white hover:bg-white/20 transition">
                    <Play className="h-4 w-4" /> Open in VLC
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
                  <Play className="h-4 w-4 fill-white" /> Play Now
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-white/50">
                <span className="inline-flex items-center gap-1.5">
                  <Subtitles className="h-3.5 w-3.5" />
                  {subtitles.length} OpenSubtitles tracks ready across all languages
                </span>
                <Link to="/settings" className="inline-flex items-center gap-1 text-[#2997FF] hover:underline">
                  <Settings className="h-3.5 w-3.5" /> Add Debrid Key
                </Link>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
};
