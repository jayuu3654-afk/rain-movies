import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaSummary } from '../types/media';
import { MediaCard } from './MediaCard';

interface MediaRailProps {
  title: string;
  subtitle?: string;
  items: MediaSummary[];
  loading?: boolean;
  progressMap?: Record<string, number>;
  action?: React.ReactNode;
}

export const MediaRail: React.FC<MediaRailProps> = ({
  title,
  subtitle,
  items,
  loading,
  progressMap,
  action,
}) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const scrollBy = (direction: -1 | 1) => {
    if (!scrollerRef.current) return;
    const width = scrollerRef.current.clientWidth;
    scrollerRef.current.scrollBy({ left: direction * Math.max(360, width * 0.78), behavior: 'smooth' });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section className="relative mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 py-5">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-tight text-white">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-[13px] text-white/45">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {action}
          <button
            onClick={() => scrollBy(-1)}
            aria-label="Scroll left"
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full glass text-white/75 transition hover:bg-white/15 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scrollBy(1)}
            aria-label="Scroll right"
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full glass text-white/75 transition hover:bg-white/15 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar flex gap-4 overflow-x-auto pb-2 snap-x snap-proximity overscroll-x-contain"
      >
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="w-[148px] sm:w-[168px] shrink-0">
                <div className="aspect-[2/3] w-full rounded-2xl skeleton" />
                <div className="mt-2.5 h-3.5 w-3/4 rounded skeleton" />
                <div className="mt-1.5 h-3 w-1/2 rounded skeleton" />
              </div>
            ))
          : items.map((item) => (
              <MediaCard
                key={`${item.type}-${item.id}`}
                item={item}
                compact
                progress={progressMap?.[item.id]}
              />
            ))}
      </div>
    </section>
  );
};
