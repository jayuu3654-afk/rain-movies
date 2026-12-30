import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Loader2, Sparkles } from 'lucide-react';
import { getInternationalTitles } from '../lib/api';
import { INTERNATIONAL_LANGUAGES, getInternationalLanguage } from '../lib/international';
import { MediaSummary, MediaType } from '../types/media';
import { MediaCard } from '../components/MediaCard';
import { useApp } from '../context/AppContext';

export const InternationalPage: React.FC = () => {
  const { settings } = useApp();
  const [langCode, setLangCode] = useState('hi');
  const [type, setType] = useState<MediaType>('movie');
  const [items, setItems] = useState<MediaSummary[]>([]);
  const [source, setSource] = useState<'tmdb' | 'curated'>('curated');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const currentLang = getInternationalLanguage(langCode);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPage(1);

    getInternationalTitles(langCode, type, settings.tmdbApiKey, 1)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setSource(res.source);
        setHasMore(res.hasMore);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [langCode, type, settings.tmdbApiKey]);

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const res = await getInternationalTitles(langCode, type, settings.tmdbApiKey, nextPage);
      setItems((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        return [...prev, ...res.items.filter((x) => !seen.has(x.id))];
      });
      setPage(nextPage);
      setHasMore(res.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="min-h-screen bg-black pt-24 pb-24">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.07] border border-white/10 px-3 py-1 text-[11.5px] font-medium text-[#2997FF] mb-3">
              <Globe2 className="h-3.5 w-3.5" />
              International Cinema · 21 Languages
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
              {currentLang.flag} {currentLang.label}{' '}
              <span className="text-white/40 font-normal">{currentLang.native}</span>
            </h1>
            <p className="mt-1.5 text-[14px] text-white/55">
              Real international movies & series with live Torrentio streams & multi-language subtitles.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1 border border-white/10">
            {(['movie', 'series'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`rounded-full px-5 py-1.5 text-[13px] font-medium capitalize transition ${
                  type === t ? 'bg-white text-black' : 'text-white/65 hover:text-white'
                }`}
              >
                {t === 'movie' ? 'Movies' : 'Series'}
              </button>
            ))}
          </div>
        </div>

        {/* Source badge */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl glass px-4 py-3 text-[12.5px]">
          <span className="text-white/70">
            {source === 'tmdb' ? (
              <>
                <span className="text-emerald-400 font-medium">● Live TMDB Discovery active</span> — unlimited{' '}
                {currentLang.label} titles with automatic IMDb & Torrentio matching.
              </>
            ) : (
              <>
                <span className="text-white font-medium">Built-in World Catalog</span> — curated{' '}
                {currentLang.label} cinema (no API key needed). Add a free TMDB key for unlimited live pages.
              </>
            )}
          </span>
          {source === 'curated' && (
            <Link to="/settings" className="text-[#2997FF] font-medium hover:underline shrink-0">
              Unlock Unlimited via TMDB →
            </Link>
          )}
        </div>

        {/* All 21 Languages pill switcher */}
        <div className="mb-8 flex flex-wrap gap-2">
          {INTERNATIONAL_LANGUAGES.map((l) => {
            const active = l.code === langCode;
            return (
              <button
                key={l.code}
                onClick={() => setLangCode(l.code)}
                className={`rounded-full px-4 py-2 text-[12.5px] font-medium transition ${
                  active
                    ? 'bg-white text-black shadow-sm'
                    : 'bg-white/[0.06] text-white/75 border border-white/[0.08] hover:bg-white/[0.14] hover:text-white'
                }`}
              >
                {l.flag} {l.label}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i}>
                <div className="aspect-[2/3] rounded-2xl skeleton" />
                <div className="mt-2.5 h-3.5 w-3/4 rounded skeleton" />
                <div className="mt-1.5 h-3 w-1/2 rounded skeleton" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl glass py-20 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-white/35 mb-3" />
            <p className="text-[15px] text-white/70">
              No {currentLang.label} {type} titles loaded yet.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
              {items.map((item) => (
                <MediaCard key={`${item.type}-${item.id}`} item={item} />
              ))}
            </div>

            {hasMore && (
              <div className="mt-12 flex justify-center">
                <button
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-full glass-pill px-8 py-3 text-[13.5px] font-medium text-white hover:bg-white/15 transition disabled:opacity-60"
                >
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                  Load More {currentLang.label} {type === 'movie' ? 'Movies' : 'Series'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
