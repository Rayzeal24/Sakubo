// Relais Sakubo -> EODHD (Cloudflare Worker).
// À coller dans Cloudflare. La clé EODHD n'est PAS ici : elle est rangée
// dans Cloudflare comme « secret » nommé EODHD_KEY.
// Seule ton appli (rayzeal24.github.io) a le droit d'utiliser ce relais.

const APP = 'https://rayzeal24.github.io';

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': APP,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (origin !== APP) return new Response('Accès réservé à Sakubo', { status: 403, headers: cors });
    if (!env.EODHD_KEY) return new Response('Secret EODHD_KEY manquant', { status: 500, headers: cors });

    const url = new URL(req.url);
    // Seulement deux demandes possibles : recherche par ISIN et cours de fin de journée.
    const m = url.pathname.match(/^\/(search|eod)\/([A-Za-z0-9._-]{1,30})$/);
    if (!m) return new Response('Demande inconnue', { status: 404, headers: cors });

    const target = new URL('https://eodhd.com/api/' + m[1] + '/' + m[2]);
    for (const k of ['from', 'to']) {
      const v = url.searchParams.get(k);
      if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) target.searchParams.set(k, v);
    }
    target.searchParams.set('fmt', 'json');
    target.searchParams.set('api_token', env.EODHD_KEY);

    const r = await fetch(target);
    return new Response(r.body, {
      status: r.status,
      headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  }
};
