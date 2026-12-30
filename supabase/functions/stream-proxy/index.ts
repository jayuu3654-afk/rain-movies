// Standalone CORS proxy for Rain Movies Direct Stream Extractors & Stremio HTTP addons.
// Deploy: supabase functions deploy stream-proxy --no-verify-jwt
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const reqUrl = new URL(req.url);
    const target = reqUrl.searchParams.get("url");

    if (!target || !/^https:\/\//i.test(target)) {
      return new Response(JSON.stringify({ error: "Missing or invalid https url parameter" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const upstream = await fetch(target, {
      signal: controller.signal,
      headers: {
        "User-Agent": "RainMovies/1.0 (+direct-stream-proxy)",
        Accept: "application/json, text/plain, */*",
      },
    });
    clearTimeout(timeout);

    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        ...corsHeaders,
        "Content-Type": upstream.headers.get("Content-Type") || "application/json",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Proxy fetch failed" }),
      {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
