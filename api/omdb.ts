import { handleOmdb } from './_tmdb-core';

/** Vercel Function: /api/omdb?i=tt0081505 → { rating, votes } z IMDb (opcjonalnie). */
export async function GET(request: Request) {
  return handleOmdb(new URL(request.url), process.env.OMDB_API_KEY);
}
