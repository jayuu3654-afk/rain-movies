import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Check, Info, Play, Star } from 'lucide-react';
import { MediaSummary } from '../types/media';
import { useApp } from '../context/AppContext';

interface HeroSpotlightProps {
  items: MediaSummary[];
}

export const HeroSpotlight: React.FC<HeroSpotlightProps> = ({ items }) => {
  const { isInWatchlist, toggleWatchlist } = useApp();
  const featured = items.slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (featured.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featured.length);
    }, 8500);
    return () => window.clearInterval(timer);
  }, [featured.length]);

  if (featured.length === 0) {
    return (
      <div className="relative h-[78vh] min-h-[540px] w-full bg-[#09090b] skeleton" />
    );
  }

  const current = featured[activeIndex] || featured[0];
  const saved = isInWatchlist(current.id);
  const backdrop = current.background || current.poster;

  return (
    <section className="relative h-[82vh] min-h-[560px] max-h-[820px] w-full overflow-hidden bg-black">
      {/* Backdrop image with crossfade */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 will-change-transform"
        >
          {backdrop && (
            <img
              src={backdrop}
              alt={current.name}
              className="h-full w-full object-cover object-top"
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Apple TV+ multi-layer gradient scrims */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/30" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />

      {/* Content */}
      <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-16 sm:px-8 lg:px-12">
        <motion.div
          key={`meta-${current.id}`}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px] font-medium text-white/80">
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 uppercase tracking-wider text-[10px] backdrop-blur-md border border-white/10">
              {current.type === 'series' ? 'Series' : 'Movie'}
            </span>
            {current.imdbRating && (
              <span className="flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-0.5 backdrop-blur-md border border-white/10">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {current.imdbRating} IMDb
              </span>
            )}
            {current.year && <span>{current.year}</span>}
            {current.runtime && <span>· {current.runtime}</span>}
          </div>

          <h1 className="text-4xl sm:text-6xl font-bold tracking-[-0.035em] text-white leading-[1.03] drop-shadow-2xl">
            {current.name}
          </h1>

          {current.genres && current.genres.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {current.genres.slice(0, 4).map((g) => (
                <span key={g} className="text-[12px] text-white/60">
                  {g}
                </span>
              ))}
            </div>
          )}

          {current.description && (
            <p className="mt-4 line-clamp-3 max-w-xl text-[15px] leading-relaxed text-white/75">
              {current.description}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={`/title/${current.type}/${current.id}`}
              className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-[14px] font-semibold text-black shadow-lg transition hover:bg-white/90 hover:scale-[1.02] active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-black" />
              Watch & Streams
            </Link>

            <button
              onClick={() => toggleWatchlist(current)}
              className="inline-flex items-center gap-2 rounded-full glass-pill px-6 py-3 text-[14px] font-medium text-white transition hover:bg-white/15 active:scale-[0.98]"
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

            <Link
              to={`/title/${current.type}/${current.id}`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full glass-pill text-white/85 transition hover:bg-white/15 hover:text-white"
              aria-label="More details"
            >
              <Info className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>

        {/* Pagination dots */}
        <div className="mt-8 flex items-center gap-2">
          {featured.map((item, idx) => (
            <button
              key={item.id}
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show ${item.name}`}
              className={`h-1 rounded-full transition-all duration-300 ${
                idx === activeIndex ? 'w-8 bg-white' : 'w-2 bg-white/30 hover:bg-white/55'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
