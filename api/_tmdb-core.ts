/**
 * Wspólna logika pośrednika TMDB – używana przez funkcję Vercela (api/tmdb.ts)
 * i przez serwer deweloperski Vite (vite.config.ts). Klucz nigdy nie trafia do przeglądarki.
 */

const ALLOWED = [
  /^search\/movie$/,
  /^movie\/\d+$/,
  /^movie\/\d+\/watch\/providers$/,
  /^discover\/movie$/,
  /^genre\/movie\/list$/,
  /^configuration$/,
];

const ALLOWED_PARAMS = new Set([
  'query',
  'page',
  'language',
  'region',
  'include_adult',
  'append_to_response',
  'sort_by',
  'vote_average.gte',
  'vote_average.lte',
  'vote_count.gte',
  'with_genres',
  'without_genres',
  'primary_release_date.gte',
  'primary_release_date.lte',
  'with_watch_providers',
  'watch_region',
  'with_watch_monetization_types',
  'year',
]);

// bardzo prosty limit zapytań na instancję (best effort)
const hits = new Map<string, { n: number; t: number }>();
function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > 60_000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  h.n++;
  return h.n > 240;
}

function json(status: number, body: unknown, cache = 'no-store') {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache },
  });
}

export async function handleTmdb(url: URL, ip: string, key: string | undefined): Promise<Response> {
  if (!key) return json(500, { error: 'Brak zmiennej TMDB_API_KEY na serwerze.' });
  if (limited(ip)) return json(429, { error: 'Za dużo zapytań – odczekaj chwilę.' });

  const path = (url.searchParams.get('path') || '').replace(/^\/+/, '');
  if (!ALLOWED.some((r) => r.test(path))) return json(400, { error: 'Niedozwolona ścieżka.' });

  const target = new URL(`https://api.themoviedb.org/3/${path}`);
  url.searchParams.forEach((v, k) => {
    if (ALLOWED_PARAMS.has(k)) target.searchParams.set(k, v);
  });

  const headers: Record<string, string> = { accept: 'application/json' };
  // klucz v4 (token „eyJ…”) idzie w nagłówku, klucz v3 w parametrze
  if (key.startsWith('eyJ')) headers.authorization = `Bearer ${key}`;
  else target.searchParams.set('api_key', key);

  try {
    const r = await fetch(target, { headers });
    const body = await r.text();
    const cache = r.ok ? (path.startsWith('search') ? 's-maxage=600, stale-while-revalidate=3600' : 's-maxage=21600, stale-while-revalidate=86400') : 'no-store';
    return new Response(body, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });
  } catch {
    return json(502, { error: 'TMDB nie odpowiada.' });
  }
}

export async function handleOmdb(url: URL, key: string | undefined): Promise<Response> {
  if (!key) return json(501, { error: 'Brak OMDB_API_KEY – oceny IMDb wyłączone.' }, 's-maxage=3600');
  const id = url.searchParams.get('i') || '';
  if (!/^tt\d{5,10}$/.test(id)) return json(400, { error: 'Zły identyfikator IMDb.' });
  try {
    const r = await fetch(`https://www.omdbapi.com/?i=${id}&apikey=${encodeURIComponent(key)}`);
    const d = (await r.json()) as { imdbRating?: string; imdbVotes?: string; Response?: string };
    if (d.Response === 'False') return json(404, { error: 'Nie znaleziono.' }, 's-maxage=86400');
    const rating = Number(d.imdbRating);
    const votes = Number((d.imdbVotes || '').replace(/,/g, ''));
    return json(200, { rating: isFinite(rating) ? rating : null, votes: isFinite(votes) ? votes : null }, 's-maxage=86400, stale-while-revalidate=604800');
  } catch {
    return json(502, { error: 'OMDb nie odpowiada.' });
  }
}
