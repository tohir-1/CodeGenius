// Cloudflare Worker. Variables: API_URL (chat/completions address), API_KEY (secret), ORIGIN (your site's address)
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST' || req.headers.get('Origin') !== env.ORIGIN) return new Response('Forbidden', { status: 403 });
    const body = await req.text();
    if (body.length > 50000) return new Response('Too large', { status: 413, headers: cors });
    const r = await fetch(env.API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.API_KEY}` }, body });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};
