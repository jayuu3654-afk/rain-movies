import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Globe2,
  Play,
  Star,
  Tv,
  Youtube,
} from 'lucide-react';
import { getMediaDetail, getTorrentioStreams } from '../lib/api';
import { Episode, MediaDetail, MediaType, ParsedStream } from '../types/media';
import { StreamList } from '../components/StreamList';
import { useApp } from '../context/AppContext';

export const DetailPage: React.FC = () => {
  const { type, id } = useParams<{ type: MediaType; id: string }>();
  const navigate = useNavigate();
  const { settings, isInWatchlist, toggleWatchlist } = useApp();

  const mediaType: MediaType = type === 'series' ? 'series' : 'movie';
  const [detail, setDetail] = useState<MediaDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(true);

  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);

  const [streams, setStreams] = useState<ParsedStream[]>([]);
  const [loadingStreams, setLoadingStreams] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoadingDetail(true);
    getMediaDetail(mediaType, id)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        if (mediaType === 'series' && res.videos && res.videos.length > 0) {
          const firstEp = res.videos[0];
          setSelectedSeason(firstEp.season);
          setSelectedEpisode(firstEp);
        } else {
          setSelectedEpisode(null);
        }
      })
      .catch(() => {
        if (active) setDetail(null);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [mediaType, id]);

  const seasons = useMemo(() => {
    if (!detail?.videos) return [];
    return Array.from(new Set(detail.videos.map((v) => v.season))).sort((a, b) => a - b);
  }, [detail]);

  const seasonEpisodes = useMemo(() => {
    if (!detail?.videos) return [];
    return detail.videos.filter((v) => v.season === selectedSeason);
  }, [detail, selectedSeason]);

  const fetchStreams = useCallback(async () => {
    if (!id) return;
    if (mediaType === 'series' && !selectedEpisode) return;
    setLoadingStreams(true);
    setStreamError(null);
    try {
      const list = await getTorrentioStreams(
        mediaType,
        id,
        settings,
        selectedEpisode?.season,
        selectedEpisode?.episode
      );
      setStreams(list);
    } catch (err) {
      setStreamError(err instanceof Error ? err.message : 'Could not fetch Torrentio streams.');
      setStreams([]);
    } finally {
      setLoadingStreams(false);
    }
  }, [id, mediaType, settings, selectedEpisode]);

  useEffect(() => {
    fetchStreams();
  }, [fetchStreams]);

  const handlePlayStream = (stream: ParsedStream) => {
    if (!detail) return;
    navigate(`/watch/${mediaType}/${detail.id}`, {
      state: {
        detail,
        stream,
        episode: selectedEpisode,
      },
    });
  };

  if (loadingDetail) {
    return (
      <div className="min-h-screen bg-black">
        <div className="h-[60vh] w-full skeleton" />
        <div className="mx-auto max-w-6xl px-6 py-10 space-y-4">
          <div className="h-10 w-1/3 rounded skeleton" />
          <div className="h-4 w-2/3 rounded skeleton" />
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-center">
        <h1 className="text-2xl font-semibold text-white">Title not found</h1>
        <button
          onClick={() => navigate(-1)}
          className="mt-5 rounded-full bg-white px-6 py-2.5 text-[13px] font-semibold text-black"
        >
          Go Back
        </button>
      </div>
    );
  }

  const saved = isInWatchlist(detail.id);
  const trailerId = detail.trailers?.[0]?.source;

  return (
    <div className="min-h-screen bg-black pb-24">
      {/* Cinematic backdrop */}
      <div className="relative h-[58vh] min-h-[420px] w-full overflow-hidden">
        {(detail.background || detail.poster) && (
          <img
            src={detail.background || detail.poster}
            alt={detail.name}
            className="h-full w-full object-cover object-top"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/30 to-transparent" />

        <button
          onClick={() => navigate(-1)}
          className="absolute left-5 sm:left-10 top-24 z-20 inline-flex items-center gap-2 rounded-full glass px-4 py-2 text-[13px] font-medium text-white hover:bg-white/20 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      </div>

      {/* Main content */}
      <div className="relative z-10 mx-auto -mt-44 max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Poster */}
          <div className="hidden md:block w-[220px] shrink-0">
            <div className="aspect-[2/3] overflow-hidden rounded-2xl bg-[#111] border border-white/15 shadow-2xl">
              {detail.poster && (
                <img src={detail.poster} alt={detail.name} className="h-full w-full object-cover" />
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 pt-2">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-white/80 mb-3">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 uppercase tracking-wider text-[10px] font-semibold">
                {mediaType}
              </span>
              {detail.imdbRating && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-0.5 border border-white/10">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {detail.imdbRating}
                </span>
              )}
              {detail.year && <span>{detail.year}</span>}
              {detail.runtime && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {detail.runtime}
                </span>
              )}
              {detail.country && (
                <span className="inline-flex items-center gap-1">
                  <Globe2 className="h-3 w-3" />
                  {detail.country}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-white">
              {detail.name}
            </h1>

            {detail.genres && detail.genres.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {detail.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full bg-white/[0.07] px-3 py-1 text-[11.5px] text-white/75 border border-white/[0.08]"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}

            {detail.description && (
              <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-white/75">
                {detail.description}
              </p>
            )}

            {detail.cast && detail.cast.length > 0 && (
              <p className="mt-4 text-[13px] text-white/55">
                <span className="text-white/80 font-medium">Cast:</span>{' '}
                {detail.cast.slice(0, 6).join(', ')}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() =>
                  navigate(`/watch/${mediaType}/${detail.id}`, {
                    state: { detail, stream: streams[0], episode: selectedEpisode },
                  })
                }
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-[14px] font-semibold text-black hover:bg-white/90 transition"
              >
                <Play className="h-4 w-4 fill-black" />
                {mediaType === 'series' && selectedEpisode
                  ? `Watch S${selectedEpisode.season}E${selectedEpisode.episode} Now`
                  : 'Watch Now'}
              </button>

              <button
                onClick={() => toggleWatchlist(detail)}
                className="inline-flex items-center gap-2 rounded-full glass-pill px-6 py-3 text-[14px] font-medium text-white hover:bg-white/15 transition"
              >
                {saved ? (
                  <>
                    <Check className="h-4 w-4" />
                    In Watchlist
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    Watchlist
                  </>
                )}
              </button>

              {trailerId && (
                <a
                  href={`https://www.youtube.com/watch?v=${trailerId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full glass-pill px-5 py-3 text-[13.5px] font-medium text-white/85 hover:bg-white/15 transition"
                >
                  <Youtube className="h-4 w-4 text-red-400" />
                  Trailer
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Series Season & Episode Picker */}
        {mediaType === 'series' && seasons.length > 0 && (
          <div className="mt-12 rounded-3xl glass p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-2 text-white">
                <Tv className="h-4 w-4 text-white/70" />
                <h2 className="text-[18px] font-semibold">Episodes</h2>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {seasons.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setSelectedSeason(s);
                      const first = detail.videos?.find((v) => v.season === s);
                      if (first) setSelectedEpisode(first);
                    }}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                      selectedSeason === s
                        ? 'bg-white text-black'
                        : 'bg-white/[0.06] text-white/70 hover:bg-white/[0.14]'
                    }`}
                  >
                    Season {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
              {seasonEpisodes.map((ep) => {
                const active = selectedEpisode?.id === ep.id;
                return (
                  <button
                    key={ep.id}
                    onClick={() => setSelectedEpisode(ep)}
                    className={`flex gap-3 rounded-2xl p-2.5 text-left transition border ${
                      active
                        ? 'bg-white/15 border-white/30'
                        : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-white/[0.06]">
                      {ep.thumbnail ? (
                        <img
                          src={ep.thumbnail}
                          alt={ep.title || ep.name || `Ep ${ep.episode}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] text-white/40">
                          S{ep.season}E{ep.episode}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-[#2997FF]">
                        Episode {ep.episode}
                      </p>
                      <p className="truncate text-[13px] font-medium text-white">
                        {ep.title || ep.name || `Episode ${ep.episode}`}
                      </p>
                      {(ep.overview || ep.description) && (
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] text-white/45">
                          {ep.overview || ep.description}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Torrentio Streams */}
        <div className="mt-12">
          <StreamList
            streams={streams}
            loading={loadingStreams}
            error={streamError}
            onRefresh={fetchStreams}
            onPlayStream={handlePlayStream}
          />
        </div>
      </div>
    </div>
  );
};
