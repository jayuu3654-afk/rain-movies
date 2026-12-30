# Rain Movies

A full-stack, Apple TV+-inspired movie & series streaming platform powered by **Cinemeta**, **Torrentio**, and **OpenSubtitles v3** — built with **React + Vite + TypeScript + Tailwind CSS + Framer Motion + HLS.js** and a free serverless **Supabase (Postgres + Auth + Deno Edge Functions)** backend.

## Features

- **Apple TV+ Aesthetic:** Pure obsidian canvas, frosted glass floating pill navbar, full-bleed Hero Spotlight, horizontal snap-scroll rails, smooth spring animations.
- **All Languages & Global Cinema:** Multi-language support across Hindi, English, Tamil, Telugu, Malayalam, Kannada, Punjabi, Bengali, Marathi, Gujarati, Urdu, Japanese, Korean, Chinese, Spanish, Latino, French, German, Italian, Portuguese, Russian, Arabic, Turkish, Thai, Indonesian, and more.
- **Real-Time Torrentio Stream Explorer:** Parses `4K / 1080p / 720p / 480p`, `HDR / Dolby Vision`, `HEVC / x265 / AV1`, `Atmos / TrueHD / DD+ 5.1`, seeders, file size, provider, and language flags. Filter and sort instantly.
- **All Movies & Series:** Full catalog browsing by genre, sort (`Popular` / `Top Rated`), world language collections, pagination (`Load More`), series Season/Episode picker, and instant `⌘K` search.
- **Custom Apple-Style Video Player:** HTML5 + `hls.js` player with frosted controls, live **OpenSubtitles v3** multi-language SRT→VTT auto-loading, playback speed (`0.75x–2x`), Picture-in-Picture, keyboard shortcuts (`Space`, `F`, `M`, `←/→`), and resume timestamp sync.
- **Honest Browser Playback Paths:**
  1. **Direct Web Streaming (Optional Debrid):** Real-Debrid / TorBox / AllDebrid API key configured in Settings.
  2. **1-Click External Launch:** `Stremio`, `VLC`, and `magnet:` copy (100% free, no paid service required).
  3. **Direct HTTPS / HLS Link Player:** Paste any `.m3u8` / `.mp4` URL directly into Rain Player.
- **Free Serverless Backend (Supabase):** Cloud-synced Watchlist, Watch History, User Settings & Debrid preferences with Row Level Security (RLS). Runs seamlessly in **localStorage fallback mode** before Supabase is connected.

## Local Development

```bash
npm install
npm run dev
```

Vite's built-in proxy handles `/api/cinemeta`, `/api/torrentio`, and `/api/opensubtitles` automatically in dev mode.

## Supabase Setup (Bolt / Lovable / Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
3. Deploy the Edge Function:
   ```bash
   supabase functions deploy torrentio-proxy --no-verify-jwt
   ```
4. Copy `.env.example` to `.env` and fill in:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   ```
5. Rebuild & deploy to Vercel, Netlify, Cloudflare Pages, Bolt, or Lovable.

### Ready-to-Paste Bolt / Lovable Deployment Prompt

```text
Connect this Rain Movies React + Vite app to Supabase Postgres and Deno Edge Functions:
1. Run the SQL from supabase/schema.sql to create profiles, watchlist, watch_history, and user_settings tables with RLS enabled.
2. Deploy supabase/functions/torrentio-proxy/index.ts with --no-verify-jwt to proxy Cinemeta, Torrentio, and OpenSubtitles v3 with CORS headers.
3. Configure environment variables VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from the Supabase project settings.
4. Build with `npm run build` and publish `dist/`.
```

## Disclaimer

Rain Movies does not host, store, or distribute any copyrighted media files. It is a metadata & stream-aggregation interface connecting to public community APIs (Cinemeta, Torrentio, OpenSubtitles v3). Use only for content you have the right to access.
