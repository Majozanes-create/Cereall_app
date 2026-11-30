export interface Provider {
  id: number;
  name: string;
  logo: string | null;
}

export interface Providers {
  flatrate: Provider[];
  rent: Provider[];
  buy: Provider[];
  link?: string;
}

/** Skrót filmu – wystarcza do kart, wyników i kolekcji. */
export interface Movie {
  id: number;
  title: string;
  originalTitle: string;
  year?: number;
  poster: string | null;
  rating: number; // ocena TMDB 0–10
  votes: number;
  genreIds: number[];
  overview: string;
}

export interface MovieDetails extends Movie {
  runtime?: number;
  genres: string[];
  directors: string[];
  cast: string[];
  imdbId?: string;
  tagline?: string;
  providers: Providers | null; // null = brak danych
}
