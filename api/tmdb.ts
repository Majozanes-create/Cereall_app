import { handleTmdb } from './_tmdb-core';

/** Vercel Function: /api/tmdb?path=search/movie&query=… */
export async function GET(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anon';
  return handleTmdb(new URL(request.url), ip, process.env.TMDB_API_KEY);
}
