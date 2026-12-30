import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Film, Loader2, Search, Star, Tv, X } from 'lucide-react';
import { searchCatalog } from '../lib/api';
import { MediaSummary } from '../types/media';
import { useApp } from '../context/AppContext';

export const SearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MediaSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchCatalog(query.trim());
        if (!cancelled) setResults(res.slice(0, 16));
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const handleSelect = (item: MediaSummary) => {
    setSearchOpen(false);
    navigate(`/title/${item.type}/${item.id}`);
  };

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSearchOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[12vh] backdrop-blur-xl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-3xl glass-strong shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin text-white/60" />
              ) : (
                <Search className="h-5 w-5 text-white/50" />
              )}
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any movie, series, anime, Bollywood, K-Drama..."
                className="w-full bg-transparent text-[16px] text-white placeholder:text-white/35 outline-none"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3">
              {!query.trim() && (
                <div className="px-4 py-8 text-center">
                  <p className="text-[14px] text-white/55">
                    Search globally in every language — Hindi, English, Tamil, Telugu, Korean, Japanese & more.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {['Interstellar', 'Jawan', 'RRR', 'Attack on Titan', 'Breaking Bad', 'Squid Game'].map((s) => (
                      <button
                        key={s}
                        onClick={() => setQuery(s)}
                        className="rounded-full bg-white/[0.07] px-3.5 py-1.5 text-[12px] text-white/75 border border-white/10 hover:bg-white/15 hover:text-white transition"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {query.trim() && !loading && results.length === 0 && (
                <div className="py-12 text-center text-[14px] text-white/45">
                  No results found for “{query}”
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.map((item) => (
                  <button
                    key={`${item.type}-${item.id}`}
                    onClick={() => handleSelect(item)}
                    className="flex items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-white/[0.08]"
                  >
                    <div className="h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-white/[0.06] border border-white/10">
                      {item.poster && (
                        <img
                          src={item.poster}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium text-white">{item.name}</p>
                      <div className="mt-1 flex items-center gap-2 text-[12px] text-white/50">
                        <span className="inline-flex items-center gap-1 capitalize">
                          {item.type === 'series' ? (
                            <Tv className="h-3 w-3" />
                          ) : (
                            <Film className="h-3 w-3" />
                          )}
                          {item.type}
                        </span>
                        {item.year && <span>· {item.year}</span>}
                        {item.imdbRating && (
                          <span className="inline-flex items-center gap-0.5 text-amber-400">
                            <Star className="h-2.5 w-2.5 fill-amber-400" />
                            {item.imdbRating}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
