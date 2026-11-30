import { useEffect, useState } from 'react';
import type { Movie } from '../api/types';

/** Kolekcja użytkownika – tylko w tej przeglądarce (klucz „cereall.library.v2”). */
export interface Note {
  at: number;
  text: string;
}

export interface Library {
  movies: Record<string, Movie>; // migawki filmów, które gdziekolwiek trafiły
  watched: Record<string, number>; // id → kiedy
  watchlist: Record<string, number>;
  ratings: Record<string, number>; // 0.5–10
  vibes: Record<string, string[]>; // id → vibe'y
  notes: Record<string, Note[]>;
  favorite: number | null; // honorowe miejsce
  history: number[]; // ostatnie losowania (id)
}

export const LIBRARY_KEY = 'cereall.library.v2';

const EMPTY: Library = { movies: {}, watched: {}, watchlist: {}, ratings: {}, vibes: {}, notes: {}, favorite: null, history: [] };

let current: Library = load();
const subs = new Set<(l: Library) => void>();

function load(): Library {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

function commit(next: Library) {
  current = next;
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
  } catch {
    /* pamięć niedostępna – działa do zamknięcia karty */
  }
  subs.forEach((s) => s(next));
}

/** Usuwa migawki filmów, które nigdzie już nie występują. */
function prune(l: Library): Library {
  const keep = new Set<string>([
    ...Object.keys(l.watched),
    ...Object.keys(l.watchlist),
    ...Object.keys(l.ratings),
    ...Object.keys(l.notes),
    ...Object.entries(l.vibes)
      .filter(([, v]) => v.length)
      .map(([k]) => k),
    ...l.history.map(String),
    ...(l.favorite ? [String(l.favorite)] : []),
  ]);
  const movies: Record<string, Movie> = {};
  keep.forEach((k) => l.movies[k] && (movies[k] = l.movies[k]));
  return { ...l, movies };
}

const snap = (l: Library, m: Movie) => ({ ...l.movies, [m.id]: { ...m, overview: m.overview.slice(0, 400) } });

function toggleIn(rec: Record<string, number>, id: number) {
  const n = { ...rec };
  if (n[id]) delete n[id];
  else n[id] = Date.now();
  return n;
}

export const library = {
  get: () => current,
  reload: () => commit(load()),
  toggleWatched(m: Movie) {
    const watched = toggleIn(current.watched, m.id);
    const watchlist = { ...current.watchlist };
    if (watched[m.id]) delete watchlist[m.id]; // obejrzany znika z „do obejrzenia”
    commit(prune({ ...current, movies: snap(current, m), watched, watchlist }));
  },
  toggleWatchlist(m: Movie) {
    commit(prune({ ...current, movies: snap(current, m), watchlist: toggleIn(current.watchlist, m.id) }));
  },
  setRating(m: Movie, value: number | null) {
    const ratings = { ...current.ratings };
    if (value === null) delete ratings[m.id];
    else ratings[m.id] = value;
    commit(prune({ ...current, movies: snap(current, m), ratings }));
  },
  toggleVibe(m: Movie, vibe: string): boolean {
    const now = current.vibes[m.id] ?? [];
    const has = now.includes(vibe);
    const vibes = { ...current.vibes, [m.id]: has ? now.filter((v) => v !== vibe) : [...now, vibe] };
    commit(prune({ ...current, movies: snap(current, m), vibes }));
    return !has;
  },
  addNote(m: Movie, text: string) {
    const t = text.trim();
    if (!t) return;
    const notes = { ...current.notes, [m.id]: [{ at: Date.now(), text: t.slice(0, 2000) }, ...(current.notes[m.id] ?? [])] };
    commit(prune({ ...current, movies: snap(current, m), notes }));
  },
  removeNote(m: Movie, at: number) {
    const list = (current.notes[m.id] ?? []).filter((n) => n.at !== at);
    const notes = { ...current.notes };
    if (list.length) notes[m.id] = list;
    else delete notes[m.id];
    commit(prune({ ...current, notes }));
  },
  setFavorite(m: Movie | null) {
    commit(prune({ ...current, movies: m ? snap(current, m) : current.movies, favorite: m ? m.id : null }));
  },
  pushHistory(m: Movie) {
    const history = [m.id, ...current.history.filter((h) => h !== m.id)].slice(0, 12);
    commit(prune({ ...current, movies: snap(current, m), history }));
  },
};

export function useLibrary() {
  const [lib, setLib] = useState<Library>(current);
  useEffect(() => {
    subs.add(setLib);
    const onStorage = (e: StorageEvent) => e.key === LIBRARY_KEY && library.reload();
    window.addEventListener('storage', onStorage);
    return () => {
      subs.delete(setLib);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  const counts = {
    watched: Object.keys(lib.watched).length,
    watchlist: Object.keys(lib.watchlist).length,
    rated: Object.keys(lib.ratings).length,
    boxed: Object.values(lib.vibes).filter((v) => v.length > 0).length,
  };
  const favorite = lib.favorite ? lib.movies[lib.favorite] ?? null : null;
  return { lib, counts, favorite };
}

/** Filmy z danej listy, najnowsze najpierw. */
export function moviesIn(lib: Library, list: 'watched' | 'watchlist' | { vibe: string }): Movie[] {
  if (typeof list === 'string') {
    return Object.entries(lib[list])
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => lib.movies[id])
      .filter(Boolean);
  }
  return Object.entries(lib.vibes)
    .filter(([, v]) => v.includes(list.vibe))
    .map(([id]) => lib.movies[id])
    .filter(Boolean);
}
