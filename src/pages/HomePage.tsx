import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { getCatalog, getInternationalTitles } from '../lib/api';
import { MediaSummary } from '../types/media';
import { HeroSpotlight } from '../components/HeroSpotlight';
import { MediaRail } from '../components/MediaRail';
import { useApp } from '../context/AppContext';

interface RailState {
  trendingMovies: MediaSummary[];
  popularSeries: MediaSummary[];
  topRatedMovies: MediaSummary[];
  actionMovies: MediaSummary[];
  sciFiMovies: MediaSummary[];
  thrillerMovies: MediaSummary[];
  animationAll: MediaSummary[];
  bollywood: MediaSummary[];
  korean: MediaSummary[];
  anime: MediaSummary[];
}

const initialState: RailState = {
  trendingMovies: [],
  popularSeries: [],
  topRatedMovies: [],
  actionMovies: [],
  sciFiMovies: [],
  thrillerMovies: [],
  animationAll: [],
  bollywood: [],
  korean: [],
  anime: [],
};

export const HomePage: React.FC = () => {
  const { history, settings } = useApp();
  const [data, setData] = useState<RailState>(initialState);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.allSettled([
      getCatalog('movie', 'top'),
      getCatalog('series', 'top'),
      getCatalog('movie', 'imdbRating'),
      getCatalog('movie', 'top', { genre: 'Action' }),
      getCatalog('movie', 'top', { genre: 'Sci-Fi' }),
      getCatalog('movie', 'top', { genre: 'Thriller' }),
      getCatalog('movie', 'top', { genre: 'Animation' }),
      getInternationalTitles('hi', 'movie', settings.tmdbApiKey, 1).then((r) => r.items),
      getInternationalTitles('ko', 'series', settings.tmdbApiKey, 1).then((r) => r.items),
      getInternationalTitles('ja', 'series', settings.tmdbApiKey, 1).then((r) => r.items),
    ]).then((results) => {
      if (!active) return;
      const pick = (idx: number) =>
        results[idx].status === 'fulfilled' ? (results[idx] as PromiseFulfilledResult<MediaSummary[]>).value : [];

      setData({
        trendingMovies: pick(0),
        popularSeries: pick(1),
        topRatedMovies: pick(2),
        actionMovies: pick(3),
        sciFiMovies: pick(4),
        thrillerMovies: pick(5),
        animationAll: pick(6),
        bollywood: pick(7),
        korean: pick(8),
        anime: pick(9),
      });
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [settings.tmdbApiKey]);

  const continueItems: MediaSummary[] = useMemo(
    () =>
      history.map((h) => ({
        id: h.imdb_id,
        type: h.media_type,
        name: h.title,
        poster: h.poster,
        background: h.background,
      })),
    [history]
  );

  const progressMap = useMemo(() => {
    const map: Record<string, number> = {};
    history.forEach((h) => {
      if (h.duration_seconds > 0) {
        map[h.imdb_id] = (h.progress_seconds / h.duration_seconds) * 100;
      }
    });
    return map;
  }, [history]);

  const seeAllLink = (to: string) => (
    <Link
      to={to}
      className="hidden sm:inline-flex items-center gap-0.5 text-[12.5px] font-medium text-white/55 hover:text-white transition mr-2"
    >
      See All
      <ChevronRight className="h-3.5 w-3.5" />
    </Link>
  );

  return (
    <div className="min-h-screen bg-black pb-20">
      <HeroSpotlight items={data.trendingMovies.filter((m) => Boolean(m.background))} />

      <div className="-mt-8 relative z-20 space-y-2">
        {continueItems.length > 0 && (
          <MediaRail
            title="Continue Watching"
            items={continueItems}
            progressMap={progressMap}
          />
        )}

        <MediaRail
          title="Trending Movies"
          subtitle="Popular worldwide right now"
          items={data.trendingMovies}
          loading={loading}
          action={seeAllLink('/movies')}
        />

        <MediaRail
          title="Popular Series"
          subtitle="Binge-worthy shows in every language"
          items={data.popularSeries}
          loading={loading}
          action={seeAllLink('/series')}
        />

        <MediaRail
          title="Top Rated"
          subtitle="Highest IMDb rated cinema"
          items={data.topRatedMovies}
          loading={loading}
        />

        <MediaRail
          title="Bollywood & Hindi"
          subtitle="Indian cinema & Hindi hits"
          items={data.bollywood}
          loading={loading}
          action={seeAllLink('/international')}
        />

        <MediaRail
          title="Action"
          items={data.actionMovies}
          loading={loading}
          action={seeAllLink('/movies?genre=Action')}
        />

        <MediaRail
          title="Sci-Fi & Future"
          items={data.sciFiMovies}
          loading={loading}
          action={seeAllLink('/movies?genre=Sci-Fi')}
        />

        <MediaRail
          title="Anime & Japanese"
          items={data.anime}
          loading={loading}
        />

        <MediaRail
          title="Korean Cinema & K-Drama"
          items={data.korean}
          loading={loading}
        />

        <MediaRail
          title="Thrillers"
          items={data.thrillerMovies}
          loading={loading}
          action={seeAllLink('/movies?genre=Thriller')}
        />

        <MediaRail
          title="Animation"
          items={data.animationAll}
          loading={loading}
          action={seeAllLink('/movies?genre=Animation')}
        />
      </div>
    </div>
  );
};
