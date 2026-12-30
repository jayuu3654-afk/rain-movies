import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Star } from 'lucide-react';
import { MediaSummary } from '../types/media';
import { useApp } from '../context/AppContext';

interface MediaCardProps {
  item: MediaSummary;
  progress?: number; // 0..100 for continue watching
  compact?: boolean;
}

export const MediaCard: React.FC<MediaCardProps> = ({ item, progress, compact }) => {
  const { isInWatchlist, toggleWatchlist } = useApp();
  const saved = isInWatchlist(item.id);

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWatchlist(item);
  };

  return (
    <Link
      to={`/title/${item.type}/${item.id}`}
      className={`group relative block shrink-0 snap-start outline-none ${
        compact ? 'w-[148px] sm:w-[168px]' : 'w-full'
      }`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-[#111114] border border-white/[0.08] transition-all duration-300 ease-out group-hover:scale-[1.03] group-hover:border-white/25 group-hover:shadow-[0_18px_40px_rgba(0,0,0,0.75)]">
        {item.poster ? (
          <img
            src={item.poster}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.opacity = '0';
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-4 text-center text-sm font-medium text-white/40">
            {item.name}
          </div>
        )}

        {/* Top gradient & badges */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 opacity-60 transition-opacity duration-300 group-hover:opacity-100" />

        {item.imdbRating && (
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md border border-white/10">
            <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
            {item.imdbRating}
          </div>
        )}

        <button
          onClick={handleBookmark}
          title={saved ? 'Remove from Watchlist' : 'Add to Watchlist'}
          className={`absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md border transition-all duration-200 ${
            saved
              ? 'bg-white text-black border-white opacity-100'
              : 'bg-black/50 text-white border-white/15 opacity-0 group-hover:opacity-100 hover:bg-white/20'
          }`}
        >
          {saved ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : <Bookmark className="h-3.5 w-3.5" />}
        </button>

        {/* Progress bar for Continue Watching */}
        {typeof progress === 'number' && progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
            <div
              className="h-full bg-[#2997FF] transition-all"
              style={{ width: `${Math.min(100, Math.max(2, progress))}%` }}
            />
          </div>
        )}
      </div>

      <div className="mt-2.5 px-0.5">
        <h3 className="truncate text-[13px] font-medium text-[#F5F5F7] group-hover:text-white transition-colors">
          {item.name}
        </h3>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/45">
          <span className="capitalize">{item.type}</span>
          {item.year && (
            <>
              <span>·</span>
              <span>{item.year}</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
};
