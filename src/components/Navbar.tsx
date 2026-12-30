import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { CloudRain, Search, Settings, User, Bookmark } from 'lucide-react';
import { useApp } from '../context/AppContext';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/movies', label: 'Movies' },
  { to: '/series', label: 'Series' },
  { to: '/international', label: 'World' },
  { to: '/watchlist', label: 'Watchlist' },
];

export const Navbar: React.FC = () => {
  const { user, setSearchOpen, setAuthOpen } = useApp();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex justify-center px-4 pt-4 pointer-events-none">
      <nav
        className={`pointer-events-auto flex w-full max-w-6xl items-center justify-between rounded-full px-4 py-2 transition-all duration-300 ${
          scrolled
            ? 'glass-strong shadow-glass'
            : 'bg-black/35 backdrop-blur-xl border border-white/10'
        }`}
      >
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 pl-1 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition-transform group-hover:scale-105">
            <CloudRain className="h-4 w-4 stroke-[2.2]" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-white">
            Rain<span className="text-white/55 font-normal">Movies</span>
          </span>
        </Link>

        {/* Center pill links */}
        <div className="hidden md:flex items-center gap-1 rounded-full bg-white/[0.04] p-1 border border-white/[0.06]">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-black shadow-sm'
                    : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-[13px] text-white/75 border border-white/10 transition hover:bg-white/[0.14] hover:text-white"
            aria-label="Search titles"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden sm:inline-flex items-center rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/60">
              ⌘K
            </kbd>
          </button>

          <Link
            to="/watchlist"
            className="md:hidden flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.07] text-white/80 border border-white/10 hover:bg-white/[0.14]"
            aria-label="Watchlist"
          >
            <Bookmark className="h-3.5 w-3.5" />
          </Link>

          <Link
            to="/settings"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.07] text-white/80 border border-white/10 transition hover:bg-white/[0.14] hover:text-white"
            aria-label="Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </Link>

          <button
            onClick={() => setAuthOpen(true)}
            className="flex h-8 items-center gap-1.5 rounded-full bg-white/[0.09] px-2.5 text-[12px] font-medium text-white/90 border border-white/10 transition hover:bg-white/[0.16]"
            aria-label="Account"
          >
            <User className="h-3.5 w-3.5" />
            {user && (
              <span className="hidden sm:inline max-w-[90px] truncate">
                {user.email?.split('@')[0]}
              </span>
            )}
          </button>
        </div>
      </nav>
    </header>
  );
};
