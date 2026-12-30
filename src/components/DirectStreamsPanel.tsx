import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  DirectSourceConfig,
  DirectSourceKind,
  DirectStreamItem,
  fetchAllDirectStreams,
  loadDirectSources,
  saveDirectSources,
  SOURCE_PRESETS,
} from '../lib/directStreams';
import { MediaType } from '../types/media';

interface DirectStreamsPanelProps {
  mediaType: MediaType;
  imdbId: string;
  season?: number;
  episode?: number;
  onPlayDirect: (url: string) => void;
}

export const DirectStreamsPanel: React.FC<DirectStreamsPanelProps> = ({
  mediaType,
  imdbId,
  season = 1,
  episode = 1,
  onPlayDirect,
}) => {
  const [sources, setSources] = useState<DirectSourceConfig[]>(() => loadDirectSources());
  const [streams, setStreams] = useState<DirectStreamItem[]>([]);
  const [statuses, setStatuses] = useState<
    Array<{ id: string; name: string; ok: boolean; count: number; error?: string }>
  >([]);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add-source form
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<DirectSourceKind>('stremio-addon');
  const [newUrl, setNewUrl] = useState('');

  useEffect(() => {
    saveDirectSources(sources);
  }, [sources]);

  // Reset results when title or episode changes
  useEffect(() => {
    setStreams([]);
    setStatuses([]);
    setFetched(false);
  }, [imdbId, mediaType, season, episode]);

  const handleFetch = async () => {
    if (!imdbId) return;
    setLoading(true);
    setFetched(true);
    try {
      const result = await fetchAllDirectStreams(sources, mediaType, imdbId, season, episode);
      setStreams(result.streams);
      setStatuses(result.sourceStatuses);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = newUrl.trim();
    if (!trimmedUrl || !/^https?:\/\//i.test(trimmedUrl)) return;
    const item: DirectSourceConfig = {
      id: `custom-${Date.now()}`,
      name: newName.trim() || (newKind === 'stremio-addon' ? 'Custom Addon' : 'Custom Extractor'),
      kind: newKind,
      url: trimmedUrl,
      enabled: true,
    };
    setSources((prev) => [...prev, item]);
    setNewName('');
    setNewUrl('');
  };

  const toggleSource = (id: string) => {
    setSources((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  };

  const removeSource = (id: string) => {
    setSources((prev) => prev.filter((s) => s.id !== id));
  };

  const copyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const directCount = streams.filter((s) => s.isDirectPlayable).length;
  const enabledCount = sources.filter((s) => s.enabled).length;

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-4">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
              <Zap className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[13.5px] font-semibold text-white">
                Direct Streams & Extractors
              </h3>
              <p className="text-[11.5px] text-white/45 truncate">
                Separate from existing servers · {enabledCount} source{enabledCount === 1 ? '' : 's'} active
                {fetched && !loading ? ` · ${directCount} direct / ${streams.length} total` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowManager((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium border transition ${
                showManager
                  ? 'bg-white/15 text-white border-white/25'
                  : 'bg-white/[0.05] text-white/75 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              Sources
            </button>
            <button
              onClick={handleFetch}
              disabled={loading || enabledCount === 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500 px-3.5 py-1.5 text-[12px] font-semibold text-black transition hover:bg-cyan-400 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {fetched ? 'Refresh' : 'Find Direct'}
            </button>
          </div>
        </div>

        {/* Collapsible Source Manager */}
        {showManager && (
          <div className="border-b border-white/10 bg-black/30 p-4 space-y-4">
            <div className="space-y-2">
              {sources.map((src) => (
                <div
                  key={src.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-semibold text-white truncate">
                        {src.name}
                      </span>
                      <span className="rounded px-1.5 py-0.5 text-[9.5px] font-semibold uppercase bg-white/10 text-white/65">
                        {src.kind === 'stremio-addon' ? 'Stremio Addon' : 'JSON Extractor'}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/40 truncate">{src.url}</p>
                    {src.note && <p className="text-[10.5px] text-white/35 mt-0.5">{src.note}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleSource(src.id)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition ${
                        src.enabled
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                          : 'bg-white/5 text-white/45 border-white/10'
                      }`}
                    >
                      {src.enabled ? 'ON' : 'OFF'}
                    </button>
                    {!src.builtIn && (
                      <button
                        onClick={() => removeSource(src.id)}
                        className="rounded-lg p-1.5 text-white/45 hover:text-red-400 hover:bg-red-500/10 transition"
                        title="Remove source"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Add custom extractor / addon */}
            <form onSubmit={handleAddSource} className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="text-[12px] font-semibold text-white/80">
                Add Custom Reversed Extractor / Stremio HTTP Addon
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Name (e.g. WebStreamr Fork)"
                  className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[12px] text-white placeholder-white/35 focus:border-cyan-400 focus:outline-none"
                />
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as DirectSourceKind)}
                  className="rounded-xl border border-white/15 bg-black/80 px-3 py-2 text-[12px] text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="stremio-addon">Stremio HTTP Addon</option>
                  <option value="json-extractor">JSON / M3U8 Extractor API</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[12px] font-semibold text-black hover:bg-white/90 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Source
                </button>
              </div>
              <input
                type="url"
                required
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder={
                  SOURCE_PRESETS.find((p) => p.kind === newKind)?.placeholder ||
                  'https://...'
                }
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-[12px] text-white placeholder-white/35 focus:border-cyan-400 focus:outline-none"
              />
              <p className="text-[10.5px] text-white/40">
                {SOURCE_PRESETS.find((p) => p.kind === newKind)?.hint}
              </p>
            </form>
          </div>
        )}

        {/* Source Status Pills */}
        {statuses.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
            {statuses.map((st) => (
              <span
                key={st.id}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium border ${
                  st.ok
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-400/20'
                    : 'bg-red-500/10 text-red-300 border-red-400/20'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${st.ok ? 'bg-emerald-400' : 'bg-red-400'}`} />
                {st.name}: {st.ok ? `${st.count} found` : st.error || 'error'}
              </span>
            ))}
          </div>
        )}

        {/* Results */}
        <div className="p-4">
          {!fetched ? (
            <p className="text-[12px] text-white/45">
              Click <strong>Find Direct</strong> to query reverse-engineered direct HTTP / M3U8 extractors separately from the built-in servers above.
            </p>
          ) : loading ? (
            <div className="flex items-center gap-2 text-[12.5px] text-white/60 py-2">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
              Querying direct stream sources for {imdbId}...
            </div>
          ) : streams.length === 0 ? (
            <p className="text-[12px] text-white/45">
              No direct streams returned for this title. Try adding a self-hosted <code>hjelev/webstreamr</code>, <code>TMDB-Embed-API</code>, or <code>StreamProvider</code> URL in <strong>Sources</strong>.
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {streams.slice(0, 20).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2.5 hover:border-cyan-400/35 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                          item.isDirectPlayable
                            ? 'bg-cyan-500/20 text-cyan-200'
                            : 'bg-amber-500/15 text-amber-200'
                        }`}
                      >
                        {item.kind === 'magnet' ? 'P2P' : item.kind.toUpperCase()}
                      </span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-white/80">
                        {item.quality}
                      </span>
                      {item.size && (
                        <span className="text-[10.5px] text-white/45">{item.size}</span>
                      )}
                      <span className="text-[10.5px] text-white/40">· {item.sourceName}</span>
                    </div>
                    <p className="text-[12px] text-white/85 truncate">{item.title}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.isDirectPlayable ? (
                      <button
                        onClick={() => onPlayDirect(item.url)}
                        className="inline-flex items-center gap-1 rounded-full bg-cyan-500 px-3 py-1.5 text-[11.5px] font-semibold text-black hover:bg-cyan-400 transition"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Play
                      </button>
                    ) : (
                      <a
                        href={item.url}
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-white/20 transition"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Open
                      </a>
                    )}
                    <button
                      onClick={() => copyUrl(item.id, item.url)}
                      className="rounded-full bg-white/[0.06] p-1.5 text-white/60 hover:bg-white/15 hover:text-white transition"
                      title="Copy URL"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
