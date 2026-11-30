import { useState } from 'react';
import type { Movie } from '../api/types';
import { rarityOf } from '../lib/rarity';

const PALETTES = [
  ['#3a2a2a', '#c0573f'],
  ['#1f2a30', '#5f9ea0'],
  ['#2a2619', '#d9a441'],
  ['#2a1f2c', '#8a6aa8'],
  ['#1e2a1f', '#7fa86a'],
  ['#2b2320', '#b9773a'],
];

/** Plakat z TMDB albo, gdy go nie ma, wydrukowana „zastępcza” okładka w stylu aplikacji. */
export function Poster({ movie, className = '', ring = true }: { movie: Movie; className?: string; ring?: boolean }) {
  const [failed, setFailed] = useState(false);
  const r = rarityOf(movie);
  const [bg, fg] = PALETTES[movie.id % PALETTES.length];
  return (
    <span className={`poster ${ring ? `poster--${r}` : ''} ${className}`}>
      {movie.poster && !failed ? (
        <img src={movie.poster} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} />
      ) : (
        <span className="poster__fake" style={{ background: `linear-gradient(160deg, ${fg}33, transparent 60%), ${bg}` }} aria-hidden="true">
          <span className="poster__fake-title">{movie.title}</span>
          <span className="poster__fake-year" style={{ color: fg }}>
            {movie.year ?? ''}
          </span>
        </span>
      )}
    </span>
  );
}
