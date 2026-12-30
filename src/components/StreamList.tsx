import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe2,
  HardDrive,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import { ParsedStream } from '../types/media';

interface StreamListProps {
  streams: ParsedStream[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onPlayStream: (stream: ParsedStream) => void;
}

const RES_FILTERS = ['All', '4K', '1080p', '720p', '480p', 'HDR'] as const;

export const StreamList: React.FC<StreamListProps> = ({
  streams,
  loading,
  error,
  onRefresh,
  onPlayStream,
}) => {
  const [resFilter, setResFilter] = useState<string>('All');
  const [langFilter, setLangFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'best' | 'seeders' | 'size'>('best');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    streams.forEach((s) => s.languages.forEach((l) => set.add(l)));
    return Array.from(set).sort();
  }, [streams]);

  const filtered = useMemo(() => {
    let list = [...streams];

    if (resFilter === 'HDR') {
      list = list.filter((s) => s.hdr.length > 0);
    } else if (resFilter !== 'All') {
      list = list.filter((s) => s.resolution === resFilter);
    }

    if (langFilter !== 'All') {
      list = list.filter((s) =>
        s.languages.some((l) => l.toLowerCase() === langFilter.toLowerCase())
      );
    }

    if (sortBy === 'seeders') {
      list.sort((a, b) => b.seeders - a.seeders);
    } else if (sortBy === 'size') {
      list.sort((a, b) => b.sizeBytes - a.sizeBytes);
    } else {
      list.sort(
        (a, b) =>
          Number(b.isCached) - Number(a.isCached) ||
          b.resolutionRank - a.resolutionRank ||
          b.seeders - a.seeders
      );
    }
    return list;
  }, [streams, resFilter, langFilter, sortBy]);

  const copyMagnet = async (stream: ParsedStream) => {
    const text = stream.magnetUrl || stream.url || stream.infoHash || '';
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopiedId(stream.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Header controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-[19px] font-semibold tracking-tight text-white">
            Torrentio Streams
          </h3>
          {!loading && (
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[12px] font-medium text-white/75">
              {filtered.length}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'best' | 'seeders' | 'size')}
            className="rounded-full bg-white/[0.07] border border-white/10 px-3.5 py-1.5 text-[12px] font-medium text-white/85 outline-none hover:bg-white/[0.12] cursor-pointer"
          >
            <option value="best" className="bg-[#111]">Sort: Best Match</option>
            <option value="seeders" className="bg-[#111]">Sort: Most Seeders</option>
            <option value="size" className="bg-[#111]">Sort: Largest Size</option>
          </select>

          <button
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] border border-white/10 px-3.5 py-1.5 text-[12px] font-medium text-white/80 hover:bg-white/[0.14] hover:text-white transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Resolution / HDR filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {RES_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setResFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
              resFilter === f
                ? 'bg-white text-black'
                : 'bg-white/[0.06] text-white/70 border border-white/[0.08] hover:bg-white/[0.12] hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}

        {availableLanguages.length > 0 && (
          <div className="ml-auto flex items-center gap-1.5">
            <Globe2 className="h-3.5 w-3.5 text-white/50" />
            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              className="rounded-full bg-white/[0.07] border border-white/10 px-3 py-1.5 text-[12px] text-white/85 outline-none cursor-pointer"
            >
              <option value="All" className="bg-[#111]">All Languages ({availableLanguages.length})</option>
              {availableLanguages.map((lang) => (
                <option key={lang} value={lang} className="bg-[#111]">
                  {lang}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center rounded-3xl glass py-16 text-white/60">
          <Loader2 className="h-6 w-6 animate-spin mb-3" />
          <p className="text-[14px]">Fetching live streams from Torrentio...</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-3xl border border-red-500/25 bg-red-500/10 p-6 text-[14px] text-red-200">
          {error}
        </div>
      )}

      {/* Empty */}
      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-3xl glass py-14 text-center">
          <p className="text-[15px] text-white/70">No streams match your current filters.</p>
          <p className="mt-1 text-[13px] text-white/45">
            Try switching filters to “All” or enabling more providers/languages in Settings.
          </p>
        </div>
      )}

      {/* Stream cards */}
      {!loading && filtered.length > 0 && (
        <div className="space-y-2.5">
          {filtered.map((stream) => (
            <div
              key={stream.id}
              className="group rounded-2xl glass p-4 transition-all duration-200 hover:bg-white/[0.09] hover:border-white/20"
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="min-w-0 flex-1">
                  {/* Badges row */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${
                        stream.resolution === '4K'
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                          : stream.resolution === '1080p'
                          ? 'bg-[#2997FF]/20 text-[#72baff] border border-[#2997FF]/30'
                          : 'bg-white/10 text-white/80 border border-white/10'
                      }`}
                    >
                      {stream.resolution}
                    </span>

                    {stream.isCached && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30">
                        <Zap className="h-3 w-3" />
                        {stream.debridTag || 'Direct'}
                      </span>
                    )}

                    {stream.quality && (
                      <span className="rounded-md bg-white/[0.07] px-2 py-0.5 text-[11px] text-white/75">
                        {stream.quality}
                      </span>
                    )}

                    {stream.hdr.map((h) => (
                      <span
                        key={h}
                        className="rounded-md bg-purple-500/20 px-2 py-0.5 text-[11px] font-semibold text-purple-200 border border-purple-400/25"
                      >
                        {h}
                      </span>
                    ))}

                    {stream.codec && (
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] text-white/65">
                        {stream.codec}
                      </span>
                    )}

                    {stream.audio && (
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] text-white/70">
                        {stream.audio}
                      </span>
                    )}

                    {stream.languages.map((lang) => (
                      <span
                        key={lang}
                        className="rounded-md bg-cyan-500/15 px-2 py-0.5 text-[11px] font-medium text-cyan-200 border border-cyan-400/20"
                      >
                        {lang}
                      </span>
                    ))}

                    {stream.isMultiAudio && !stream.languages.length && (
                      <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 text-[11px] font-medium text-cyan-200">
                        Multi-Audio
                      </span>
                    )}
                  </div>

                  {/* Filename */}
                  <p className="truncate text-[13.5px] font-medium text-white/90" title={stream.filename}>
                    {stream.filename}
                  </p>

                  {/* Stats row */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-4 text-[12px] text-white/50">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-emerald-400/80" />
                      {stream.seeders} seeders
                    </span>
                    {stream.sizeText && (
                      <span className="inline-flex items-center gap-1">
                        <HardDrive className="h-3.5 w-3.5 text-white/45" />
                        {stream.sizeText}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-white/45" />
                      {stream.provider}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {stream.url ? (
                    <button
                      onClick={() => onPlayStream(stream)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12.5px] font-semibold text-black transition hover:bg-white/90"
                    >
                      <Play className="h-3.5 w-3.5 fill-black" />
                      Play
                    </button>
                  ) : (
                    <button
                      onClick={() => onPlayStream(stream)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-[12.5px] font-semibold text-black transition hover:bg-white"
                      title="Opens in Player & provides Debrid/External options"
                    >
                      <Play className="h-3.5 w-3.5 fill-black" />
                      Watch
                    </button>
                  )}

                  {stream.stremioUrl && (
                    <a
                      href={stream.stremioUrl}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] border border-white/10 px-3.5 py-2 text-[12px] font-medium text-white/85 hover:bg-white/[0.16] transition"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Stremio
                    </a>
                  )}

                  {stream.vlcUrl && (
                    <a
                      href={stream.vlcUrl}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] border border-white/10 px-3.5 py-2 text-[12px] font-medium text-white/85 hover:bg-white/[0.16] transition"
                    >
                      VLC
                    </a>
                  )}

                  <button
                    onClick={() => copyMagnet(stream)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] border border-white/10 px-3.5 py-2 text-[12px] font-medium text-white/85 hover:bg-white/[0.16] transition"
                  >
                    {copiedId === stream.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Magnet
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
