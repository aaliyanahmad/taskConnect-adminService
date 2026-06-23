// supabase/functions/_shared/cors.ts
//
// Shared CORS headers for every admin Edge Function. The admin React panel
// calls these functions directly from the browser (via supabase-js
// `functions.invoke`), so every response — including error responses and
// the OPTIONS preflight — must include these headers or the browser will
// silently swallow the response.
//
// If you want to lock this down to only your admin panel's domain instead
// of "*", replace the Access-Control-Allow-Origin value below. For an
// internal admin tool this is lower-risk than a public-facing API, but
// tightening it is a good idea once you know your panel's deployed URL.

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/** Standard preflight response — call this first in every function. */
export function handleOptions(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  return null;
}

/** JSON success response with CORS headers applied. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** JSON error response with CORS headers applied. */
export function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status);
}
