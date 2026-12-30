import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Globe2, Loader2, Sparkles } from 'lucide-react';
import { getCatalog, searchCatalog } from '../lib/api';
import { GENRES, WORLD_COLLECTIONS } from '../lib/constants';
import { MediaSummary, MediaType } from '../types/media';
import { MediaCard } from '../components/MediaCard';

interface BrowsePageProps {
  type: MediaType;
}

export const BrowsePage: React.FC<BrowsePageProps> = ({ type }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialGenre = searchParams.get('genre') || 'All';

  const [genre, setGenre] = useState(initialGenre);
  const [sort, setSort] = useState<'top' | 'imdbRating'>('top');
  const [worldQuery, setWorldQuery] = useState<string | null>(null);
  const [items, setItems] = useState<MediaSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    setGenre(searchParams.get('genre') || 'All');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const task = worldQuery
      ? searchCatalog(worldQuery, type)
      : getCatalog(type, sort, { genre, skip: 0 });

    task
      .then((res) => {
        if (active) setItems(res);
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
  }, [type, sort, genre, worldQuery]);

  const handleLoadMore = async () => {
    if (worldQuery || loadingMore) return;
    setLoadingMore(true);
    try {
      const more = await getCatalog(type, sort, { genre, skip: items.length });
      setItems((prev) => {
        const seen = new Set(prev.map((x) => x.id));
        return [...prev, ...more.filter((x) => !seen.has(x.id))];
      });
    } finally {
      setLoadingMore(false);
    }
  };

  const selectGenre = (g: string) => {
    setWorldQuery(null);
    setGenre(g);
    if (g === 'All') {
      searchParams.delete('genre');
    } else {
      searchParams.set('genre', g);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <div className="min-h-screen bg-black pt-24 pb-20">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {type === 'movie' ? 'Movies' : 'Series'}
            </h1>
            <p className="mt-1 text-[14px] text-white/50">
              Explore global releases across every language & genre with live Torrentio streams.
            </p>
          </div>

          {!worldQuery && (
            <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1 border border-white/10">
              <button
                onClick={() => setSort('top')}
                className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition ${
                  sort === 'top' ? 'bg-white text-black' : 'text-white/65 hover:text-white'
                }`}
              >
                Popular
              </button>
              <button
                onClick={() => setSort('imdbRating')}
                className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition ${
                  sort === 'imdbRating' ? 'bg-white text-black' : 'text-white/65 hover:text-white'
                }`}
              >
                Top Rated
              </button>
            </div>
          )}
        </div>

        {/* World Languages quick switcher */}
        <div className="mb-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="inline-flex items-center gap-1.5 shrink-0 text-[12px] font-medium text-white/45 mr-1">
            <Globe2 className="h-3.5 w-3.5" />
            World:
          </span>
          {WORLD_COLLECTIONS.map((col) => {
            const active = worldQuery === col.query;
            return (
              <button
                key={col.id}
                onClick={() => setWorldQuery(active ? null : col.query)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                  active
                    ? 'bg-[#2997FF] text-white'
                    : 'bg-white/[0.06] text-white/75 border border-white/10 hover:bg-white/[0.12]'
                }`}
              >
                {col.emoji} {col.label}
              </button>
            );
          })}
        </div>

        {/* Genre chips */}
        <div className="mb-8 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {GENRES.map((g) => (
            <button
              key={g}
              onClick={() => selectGenre(g)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-[12.5px] font-medium transition ${
                !worldQuery && genre === g
                  ? 'bg-white text-black'
                  : 'bg-white/[0.05] text-white/65 border border-white/[0.08] hover:bg-white/[0.12] hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
            {Array.from({ length: 18 }).map((_, i) => (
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
            <p className="text-[15px] text-white/70">No titles found for this filter.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
              {items.map((item) => (
                <MediaCard key={`${item.type}-${item.id}`} item={item} />
              ))}
            </div>

            {!worldQuery && (
              <div className="mt-12 flex justify-center">
                <button
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-full glass-pill px-8 py-3 text-[13.5px] font-medium text-white transition hover:bg-white/15 disabled:opacity-60"
                >
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                  Load More {type === 'movie' ? 'Movies' : 'Series'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
