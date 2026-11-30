import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleOmdb, handleTmdb } from './api/_tmdb-core';

/** Lokalnie (npm run dev) obsługuje /api/tmdb i /api/omdb tak samo jak Vercel, z kluczem z pliku .env. */
function localApi(env: Record<string, string>): Plugin {
  return {
    name: 'cereall-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();
        const url = new URL(req.url, 'http://localhost');
        let r: Response;
        if (url.pathname === '/api/tmdb') r = await handleTmdb(url, 'local', env.TMDB_API_KEY);
        else if (url.pathname === '/api/omdb') r = await handleOmdb(url, env.OMDB_API_KEY);
        else return next();
        res.statusCode = r.status;
        r.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(await r.text());
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), localApi(env)],
    server: { port: 3000 },
  };
});
