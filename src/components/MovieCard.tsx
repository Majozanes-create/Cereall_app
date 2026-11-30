import { useRef } from 'react';
import type { Movie } from '../api/types';
import { Poster } from './Poster';
import { useUI } from '../state/ui';
import { useLibrary } from '../state/library';
import { vibeById } from '../data/vibes';

const LONG_MS = 420;

/**
 * Przytrzymanie (mysz lub palec) → pasek vibe'ów. Krótkie kliknięcie → karta filmu.
 * Ruch o więcej niż kilka pikseli anuluje przytrzymanie (żeby przewijanie działało normalnie).
 */
export function useLongPress(onLong: (at: { x: number; y: number }, pointerId: number) => void, onClick: () => void) {
  const t = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);

  const clear = () => {
    if (t.current) window.clearTimeout(t.current);
    t.current = null;
  };

  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      const el = e.currentTarget;
      const id = e.pointerId;
      clear();
      t.current = window.setTimeout(() => {
        fired.current = true;
        const r = el.getBoundingClientRect();
        onLong({ x: r.left + r.width / 2, y: r.top }, id);
      }, LONG_MS);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (!start.current || fired.current) return;
      if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 9) clear();
    },
    onPointerUp: () => clear(),
    onPointerCancel: () => clear(),
    onPointerLeave: () => {
      if (!fired.current) clear();
    },
    onClick: (e: React.MouseEvent) => {
      if (fired.current) {
        e.preventDefault();
        fired.current = false;
        return;
      }
      onClick();
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
}

export function MovieCard({ movie, compact = false }: { movie: Movie; compact?: boolean }) {
  const ui = useUI();
  const { lib } = useLibrary();
  const press = useLongPress(
    (at, pid) => ui.openVibes(movie, at, pid),
    () => ui.openMovie(movie),
  );
  const vibes = lib.vibes[movie.id] ?? [];
  const watched = !!lib.watched[movie.id];
  const mine = lib.ratings[movie.id];

  return (
    <button className={`mcard ${compact ? 'mcard--compact' : ''}`} {...press} aria-label={`${movie.title}${movie.year ? `, ${movie.year}` : ''}. Przytrzymaj, by przypisać vibe.`}>
      <span className="mcard__poster">
        <Poster movie={movie} />
        {watched && (
          <span className="mcard__seen" title="Obejrzany" aria-hidden="true">
            ✓
          </span>
        )}
        {vibes.length > 0 && (
          <span className="mcard__vibes" aria-hidden="true">
            {vibes.slice(0, 3).map((v) => (
              <span key={v}>{vibeById(v)?.icon}</span>
            ))}
          </span>
        )}
      </span>
      <span className="mcard__title">{movie.title}</span>
      <span className="mcard__meta">
        {movie.year ?? '—'}
        {movie.rating > 0 && <span className="mcard__rating">★ {movie.rating.toFixed(1)}</span>}
        {mine !== undefined && <span className="mcard__mine">moja {mine}</span>}
      </span>
    </button>
  );
}
