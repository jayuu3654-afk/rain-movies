// Rain Movies — Supabase Deno Edge Function Proxy
// Proxies Cinemeta, Torrentio, and OpenSubtitles v3 with clean CORS & caching.
// Deploy with: supabase functions deploy torrentio-proxy --no-verify-jwt

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

const UPSTREAMS: Record<string, string> = {
  cinemeta: 'https://v3-cinemeta.strem.io',
  torrentio: 'https://torrentio.strem.fun',
  opensubtitles: 'https://opensubtitles-v3.strem.io',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const service = url.searchParams.get('service') || '';
    const path = url.searchParams.get('path') || '';

    const base = UPSTREAMS[service];
    if (!base || !path.startsWith('/')) {
      return new Response(
        JSON.stringify({ error: 'Invalid service or path. Use ?service=cinemeta|torrentio|opensubtitles&path=/...' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Prevent SSRF or path traversal
    if (path.includes('..') || path.includes('://')) {
      return new Response(JSON.stringify({ error: 'Forbidden path' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const targetUrl = `${base}${path}`;
    const upstream = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'RainMovies/1.0 (+https://rainmovies.app)',
        Accept: 'application/json, text/plain, */*',
      },
    });

    const body = await upstream.text();
    const contentType = upstream.headers.get('content-type') || 'application/json';

    const cacheSeconds = service === 'cinemeta' ? 900 : service === 'torrentio' ? 180 : 600;

    return new Response(body, {
      status: upstream.status,
      headers: {
        ...corsHeaders,
        'Content-Type': contentType,
        'Cache-Control': `public, max-age=${cacheSeconds}`,
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Upstream proxy error' }),
      { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
