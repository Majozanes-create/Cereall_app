/** Gatunki TMDB z polskimi nazwami (używane, gdy API nie zwróci własnej listy). */
export const GENRES: { id: number; name: string }[] = [
  { id: 28, name: 'Akcja' },
  { id: 12, name: 'Przygodowy' },
  { id: 16, name: 'Animacja' },
  { id: 35, name: 'Komedia' },
  { id: 80, name: 'Kryminał' },
  { id: 99, name: 'Dokumentalny' },
  { id: 18, name: 'Dramat' },
  { id: 10751, name: 'Familijny' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'Historyczny' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Muzyczny' },
  { id: 9648, name: 'Tajemnica' },
  { id: 10749, name: 'Romans' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'Wojenny' },
  { id: 37, name: 'Western' },
];

export const genreName = (id: number) => GENRES.find((g) => g.id === id)?.name ?? '';
