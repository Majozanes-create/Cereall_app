import type { Movie, MovieDetails, Provider, Providers } from './types';
import { DEMO } from '../data/demo';
import { GENRES } from '../data/genres';

const IMG = 'https://image.tmdb.org/t/p/';
const REGION = 'PL';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = any;

// ---------- tryb: serwer TMDB albo dane przykładowe ----------

let mode: 'unknown' | 'live' | 'demo' = 'unknown';
let modeProbe: Promise<'live' | 'demo'> | null = null;
const listeners = new Set<(m: 'live' | 'demo') => void>();

export function onModeChange(fn: (m: 'live' | 'demo') => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export const currentMode = () => mode;

function setMode(m: 'live' | 'demo') {
  if (mode === m) return;
  mode = m;
  listeners.forEach((l) => l(m));
}

const cache = new Map<string, Promise<Raw>>();

async function tmdb(path: string, params: Record<string, string | number | undefined> = {}): Promise<Raw> {
  const q = new URLSearchParams({ path });
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  const key = q.toString();
  if (!cache.has(key)) {
    const p = fetch(`/api/tmdb?${key}`, { headers: { accept: 'application/json' } }).then(async (r) => {
      const type = r.headers.get('content-type') || '';
      if (!type.includes('json')) throw new Error('no-api');
      const body = await r.json();
      if (!r.ok) throw new Error(body?.error || body?.status_message || `HTTP ${r.status}`);
      return body;
    });
    cache.set(key, p);
    p.catch(() => cache.delete(key));
  }
  return cache.get(key)!;
}

/** Sprawdza raz, czy serwer TMDB działa. */
export function detectMode(): Promise<'live' | 'demo'> {
  if (mode !== 'unknown') return Promise.resolve(mode);
  if (!modeProbe) {
    modeProbe = tmdb('genre/movie/list', { language: 'pl-PL' })
      .then(() => 'live' as const)
      .catch(() => 'demo' as const)
      .then((m) => {
        setMode(m);
        return m;
      });
  }
  return modeProbe;
}

// ---------- mapowanie ----------

const year = (d?: string) => (d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : undefined);
const poster = (p?: string | null, size = 'w342') => (p ? `${IMG}${size}${p}` : null);

function toMovie(r: Raw): Movie {
  return {
    id: r.id,
    title: r.title || r.original_title || 'Bez tytułu',
    originalTitle: r.original_title || r.title || '',
    year: year(r.release_date),
    poster: poster(r.poster_path),
    rating: Math.round((r.vote_average ?? 0) * 10) / 10,
    votes: r.vote_count ?? 0,
    genreIds: r.genre_ids ?? (r.genres ? r.genres.map((g: Raw) => g.id) : []),
    overview: r.overview || '',
  };
}

function toProviders(wp: Raw): Providers | null {
  const pl = wp?.results?.[REGION];
  if (!wp) return null;
  if (!pl) return { flatrate: [], rent: [], buy: [] };
  const map = (a: Raw[] = []): Provider[] => a.map((p) => ({ id: p.provider_id, name: p.provider_name, logo: poster(p.logo_path, 'w92') }));
  return { flatrate: map([...(pl.flatrate ?? []), ...(pl.free ?? []), ...(pl.ads ?? [])]), rent: map(pl.rent), buy: map(pl.buy), link: pl.link };
}

function toDetails(r: Raw): MovieDetails {
  const crew: Raw[] = r.credits?.crew ?? [];
  return {
    ...toMovie(r),
    runtime: r.runtime || undefined,
    genres: (r.genres ?? []).map((g: Raw) => g.name),
    directors: crew.filter((c) => c.job === 'Director').map((c) => c.name),
    cast: (r.credits?.cast ?? []).slice(0, 6).map((c: Raw) => c.name),
    imdbId: r.imdb_id || r.external_ids?.imdb_id || undefined,
    tagline: r.tagline || undefined,
    providers: toProviders(r['watch/providers']),
  };
}

// ---------- publiczne API ----------

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l');

export async function searchMovies(query: string, hideAdult = true): Promise<Movie[]> {
  const q = query.trim();
  if (!q) return [];
  if ((await detectMode()) === 'demo') {
    const n = norm(q);
    return DEMO.filter((m) => norm(m.title).includes(n) || norm(m.originalTitle).includes(n) || m.directors.some((d) => norm(d).includes(n)));
  }
  const d = await tmdb('search/movie', { query: q, language: 'pl-PL', include_adult: hideAdult ? 'false' : 'true', page: 1 });
  return (d.results ?? []).map(toMovie);
}

export async function getDetails(id: number): Promise<MovieDetails> {
  if ((await detectMode()) === 'demo') {
    const m = DEMO.find((x) => x.id === id);
    if (!m) throw new Error('Nie ma takiego filmu w danych przykładowych.');
    return m;
  }
  const d = await tmdb(`movie/${id}`, { language: 'pl-PL', append_to_response: 'credits,watch/providers' });
  return toDetails(d);
}

export async function getGenres(): Promise<{ id: number; name: string }[]> {
  if ((await detectMode()) === 'demo') return GENRES;
  try {
    const d = await tmdb('genre/movie/list', { language: 'pl-PL' });
    return (d.genres ?? []).map((g: Raw) => ({ id: g.id, name: g.name.charAt(0).toUpperCase() + g.name.slice(1) }));
  } catch {
    return GENRES;
  }
}

export async function getImdbRating(imdbId?: string): Promise<{ rating: number | null; votes: number | null } | null> {
  if (!imdbId || mode !== 'live') return null;
  try {
    const r = await fetch(`/api/omdb?i=${encodeURIComponent(imdbId)}`);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export interface RandomFilters {
  minRating: number;
  genreId: number | null;
  yearFrom: number;
  yearTo: number;
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** Losuje film z całej bazy TMDB według filtrów. Zwraca null, gdy nic nie pasuje. */
export async function randomFromDatabase(f: RandomFilters, hideAdult = true): Promise<MovieDetails | null> {
  if ((await detectMode()) === 'demo') {
    const pool = DEMO.filter(
      (m) => m.rating >= f.minRating && (!f.genreId || m.genreIds.includes(f.genreId)) && (m.year ?? 0) >= f.yearFrom && (m.year ?? 9999) <= f.yearTo,
    );
    return pool.length ? pick(pool) : null;
  }
  const params = {
    language: 'pl-PL',
    include_adult: hideAdult ? 'false' : 'true',
    sort_by: 'popularity.desc',
    'vote_average.gte': f.minRating || undefined,
    'vote_count.gte': f.minRating >= 7 ? 300 : 120,
    with_genres: f.genreId ?? undefined,
    'primary_release_date.gte': `${f.yearFrom}-01-01`,
    'primary_release_date.lte': `${f.yearTo}-12-31`,
  };
  const first = await tmdb('discover/movie', { ...params, page: 1 });
  const total = Math.min(first.total_pages ?? 0, 60); // dalej to już głównie szum
  if (!total) return null;
  const page = 1 + Math.floor(Math.random() * total);
  const d = page === 1 ? first : await tmdb('discover/movie', { ...params, page });
  const results: Raw[] = (d.results ?? []).filter((r: Raw) => r.poster_path);
  if (!results.length) return null;
  return getDetails(pick(results).id);
}
