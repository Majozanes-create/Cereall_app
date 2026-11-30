import type { Movie } from '../api/types';

export type Rarity = 'hit' | 'known' | 'niche' | 'gold';

/** Progi w jednym miejscu (liczby głosów z TMDB są ok. 50–100× mniejsze niż na IMDb). */
export const RARITY_CONFIG = {
  hitVotes: 8000,
  knownVotes: 1500,
  goldBeforeYear: 1995,
  goldMinRating: 7.3,
  goldMaxVotes: 4000,
};

export const RARITY_LABEL: Record<Rarity, string> = {
  hit: 'Hit',
  known: 'Znany',
  niche: 'Nisza',
  gold: 'Złota perełka',
};

export function rarityOf(m: Pick<Movie, 'votes' | 'year' | 'rating'>): Rarity {
  const c = RARITY_CONFIG;
  if ((m.year ?? 9999) < c.goldBeforeYear && m.rating >= c.goldMinRating && m.votes < c.goldMaxVotes) return 'gold';
  if (m.votes >= c.hitVotes) return 'hit';
  if (m.votes >= c.knownVotes) return 'known';
  return 'niche';
}
