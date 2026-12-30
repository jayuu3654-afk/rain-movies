import React, { useState } from 'react';
import { Check, ExternalLink, Globe2, KeyRound, Save, Shield, Sparkles } from 'lucide-react';
import {
  ALL_LANGUAGES,
  DEBRID_PROVIDERS,
  DEFAULT_SETTINGS,
  QUALITY_FILTERS,
  TORRENTIO_PROVIDERS,
} from '../lib/constants';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { UserSettings } from '../types/media';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, user } = useApp();
  const [draft, setDraft] = useState<UserSettings>(settings);
  const [savedToast, setSavedToast] = useState(false);

  const toggleItem = (list: string[], value: string) =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const handleSave = async () => {
    await updateSettings(draft);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  const toggleLanguage = (code: string) => {
    if (code === 'all') {
      setDraft({ ...draft, languages: ['all'] });
      return;
    }
    const withoutAll = draft.languages.filter((l) => l !== 'all');
    const next = toggleItem(withoutAll, code);
    setDraft({ ...draft, languages: next.length === 0 ? ['all'] : next });
  };

  return (
    <div className="min-h-screen bg-black pt-24 pb-24">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">Settings</h1>
            <p className="mt-1 text-[14px] text-white/50">
              Configure Torrentio providers, all languages, quality filters & Debrid streaming.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDraft(DEFAULT_SETTINGS)}
              className="rounded-full glass px-4 py-2 text-[12.5px] font-medium text-white/75 hover:text-white"
            >
              Reset
            </button>
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-[13.5px] font-semibold text-black hover:bg-white/90 transition"
            >
              {savedToast ? <Check className="h-4 w-4 text-emerald-600" /> : <Save className="h-4 w-4" />}
              {savedToast ? 'Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Cloud sync status */}
        <div className="rounded-3xl glass p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
              <Shield className="h-5 w-5 text-[#2997FF]" />
            </div>
            <div>
              <p className="text-[14.5px] font-semibold text-white">
                {user ? 'Cloud Sync Active (Supabase)' : isSupabaseConfigured ? 'Sign in to Sync' : 'Local Browser Mode'}
              </p>
              <p className="text-[12.5px] text-white/50">
                {user
                  ? `Synced with ${user.email}`
                  : 'Watchlist, History & Torrentio settings are saved locally.'}
              </p>
            </div>
          </div>
        </div>

        {/* Languages (ALL LANGUAGES) */}
        <section className="rounded-3xl glass p-6">
          <div className="flex items-center gap-2 mb-1">
            <Globe2 className="h-4 w-4 text-[#2997FF]" />
            <h2 className="text-[17px] font-semibold text-white">Stream Languages (All Supported)</h2>
          </div>
          <p className="text-[13px] text-white/50 mb-4">
            Select “All Languages” or prioritize specific languages in Torrentio results.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => toggleLanguage('all')}
              className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition ${
                draft.languages.includes('all')
                  ? 'bg-[#2997FF] text-white'
                  : 'bg-white/[0.06] text-white/70 border border-white/10 hover:bg-white/[0.12]'
              }`}
            >
              🌍 All Languages
            </button>
            {ALL_LANGUAGES.map((lang) => {
              const active = draft.languages.includes(lang.code);
              return (
                <button
                  key={lang.code}
                  onClick={() => toggleLanguage(lang.code)}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                    active
                      ? 'bg-white text-black'
                      : 'bg-white/[0.06] text-white/70 border border-white/[0.08] hover:bg-white/[0.12]'
                  }`}
                >
                  {lang.flag} {lang.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Optional Free TMDB API Key for Unlimited International Discovery */}
        <section className="rounded-3xl glass p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-cyan-400" />
            <h2 className="text-[17px] font-semibold text-white">Unlimited International Movies (Optional Free TMDB Key)</h2>
          </div>
          <p className="text-[13px] text-white/55">
            Rain Movies already includes a curated 21-language World Cinema catalog with zero setup. Add a free TMDB API key to unlock unlimited live discovery across every language on Earth (with automatic IMDb ID & Torrentio stream matching).
          </p>
          <input
            type="password"
            value={draft.tmdbApiKey || ''}
            onChange={(e) => setDraft({ ...draft, tmdbApiKey: e.target.value })}
            placeholder="Paste optional TMDB v3 API Key"
            className="w-full rounded-xl bg-white/[0.07] border border-white/10 px-4 py-2.5 text-[13.5px] text-white placeholder:text-white/30 outline-none focus:border-white/30"
          />
          <a
            href="https://www.themoviedb.org/settings/api"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[12.5px] text-[#2997FF] hover:underline"
          >
            Get a free TMDB API key
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </section>

        {/* Debrid Integration */}
        <section className="rounded-3xl glass p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-400" />
            <h2 className="text-[17px] font-semibold text-white">Direct Web Streaming (Optional Debrid)</h2>
          </div>
          <p className="text-[13px] text-white/50">
            Connect Real-Debrid, TorBox, or AllDebrid to stream 4K/1080p directly inside Rain Player without opening Stremio or VLC.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[12px] text-white/55">Debrid Provider</label>
              <select
                value={draft.debridProvider}
                onChange={(e) =>
                  setDraft({ ...draft, debridProvider: e.target.value as UserSettings['debridProvider'] })
                }
                className="w-full rounded-xl bg-white/[0.07] border border-white/10 px-4 py-2.5 text-[13.5px] text-white outline-none"
              >
                {DEBRID_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#111]">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] text-white/55">API Key</label>
              <input
                type="password"
                value={draft.debridApiKey}
                onChange={(e) => setDraft({ ...draft, debridApiKey: e.target.value })}
                disabled={draft.debridProvider === 'none'}
                placeholder="Paste your Debrid API token"
                className="w-full rounded-xl bg-white/[0.07] border border-white/10 px-4 py-2.5 text-[13.5px] text-white placeholder:text-white/30 outline-none disabled:opacity-40"
              />
            </div>
          </div>

          {draft.debridProvider !== 'none' && (
            <a
              href={DEBRID_PROVIDERS.find((p) => p.id === draft.debridProvider)?.keyUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[#2997FF] hover:underline"
            >
              Get your API key
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </section>

        {/* Torrentio Providers */}
        <section className="rounded-3xl glass p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[17px] font-semibold text-white">Torrentio Providers</h2>
              <p className="text-[12.5px] text-white/50">
                {draft.providers.length} of {TORRENTIO_PROVIDERS.length} enabled (Global, Anime, Hindi, Spanish, Russian, Portuguese)
              </p>
            </div>
            <button
              onClick={() => setDraft({ ...draft, providers: TORRENTIO_PROVIDERS.map((p) => p.id) })}
              className="text-[12px] font-medium text-[#2997FF] hover:underline"
            >
              Enable All
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {TORRENTIO_PROVIDERS.map((p) => {
              const active = draft.providers.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => setDraft({ ...draft, providers: toggleItem(draft.providers, p.id) })}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                    active
                      ? 'bg-white text-black'
                      : 'bg-white/[0.06] text-white/60 border border-white/[0.08] hover:bg-white/[0.12]'
                  }`}
                >
                  {p.label}
                  <span className={`ml-1.5 text-[10px] ${active ? 'text-black/55' : 'text-white/35'}`}>
                    {p.region}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quality & Sort */}
        <section className="rounded-3xl glass p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <h2 className="text-[17px] font-semibold text-white">Exclude Qualities</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUALITY_FILTERS.map((q) => {
                const excluded = draft.qualityFilters.includes(q.id);
                return (
                  <button
                    key={q.id}
                    onClick={() =>
                      setDraft({ ...draft, qualityFilters: toggleItem(draft.qualityFilters, q.id) })
                    }
                    className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                      excluded
                        ? 'bg-red-500/25 text-red-200 border border-red-400/35'
                        : 'bg-white/[0.06] text-white/70 border border-white/[0.08] hover:bg-white/[0.12]'
                    }`}
                  >
                    {excluded ? '✕ ' : ''}
                    {q.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] text-white/55">Default Torrentio Sort</label>
            <select
              value={draft.sortBy}
              onChange={(e) => setDraft({ ...draft, sortBy: e.target.value as UserSettings['sortBy'] })}
              className="w-full sm:w-72 rounded-xl bg-white/[0.07] border border-white/10 px-4 py-2.5 text-[13.5px] text-white outline-none"
            >
              <option value="qualityseeders" className="bg-[#111]">By Quality then Seeders</option>
              <option value="seeders" className="bg-[#111]">By Seeders</option>
              <option value="qualitysize" className="bg-[#111]">By Quality then Size</option>
              <option value="size" className="bg-[#111]">By Size</option>
            </select>
          </div>
        </section>
      </div>
    </div>
  );
};
