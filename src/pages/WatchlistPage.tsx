import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MediaCard } from '../components/MediaCard';
import { clearWatchHistory } from '../lib/storage';

export const WatchlistPage: React.FC = () => {
  const { watchlist, history, refreshUserData } = useApp();
  const [filter, setFilter] = useState<'all' | 'movie' | 'series'>('all');

  const items = watchlist
    .filter((w) => filter === 'all' || w.media_type === filter)
    .map((w) => ({
      id: w.imdb_id,
      type: w.media_type,
      name: w.title,
      poster: w.poster,
      background: w.background,
      year: w.year,
      imdbRating: w.rating,
      genres: w.genres,
    }));

  return (
    <div className="min-h-screen bg-black pt-24 pb-20">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">Watchlist</h1>
            <p className="mt-1 text-[14px] text-white/50">
              {watchlist.length} saved {watchlist.length === 1 ? 'title' : 'titles'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1 border border-white/10">
              {(['all', 'movie', 'series'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilter(t)}
                  className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium capitalize transition ${
                    filter === t ? 'bg-white text-black' : 'text-white/65 hover:text-white'
                  }`}
                >
                  {t === 'all' ? 'All' : t === 'movie' ? 'Movies' : 'Series'}
                </button>
              ))}
            </div>

            {history.length > 0 && (
              <button
                onClick={async () => {
                  await clearWatchHistory();
                  await refreshUserData();
                }}
                className="inline-flex items-center gap-1.5 rounded-full glass px-3.5 py-2 text-[12px] text-white/70 hover:text-red-300 hover:bg-red-500/10 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl glass py-24 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-white/30 mb-3" />
            <h2 className="text-[18px] font-semibold text-white">Your watchlist is empty</h2>
            <p className="mt-1 text-[14px] text-white/50 mb-6">
              Save movies and series from anywhere to pick them up anytime.
            </p>
            <Link
              to="/movies"
              className="inline-flex items-center rounded-full bg-white px-6 py-2.5 text-[13.5px] font-semibold text-black hover:bg-white/90"
            >
              Browse Movies
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
            {items.map((item) => (
              <MediaCard key={`${item.type}-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
