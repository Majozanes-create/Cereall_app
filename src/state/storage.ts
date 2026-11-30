/** Kopia zapasowa: wszystko, co Cereall trzyma lokalnie pod kluczami „cereall.*”. */
const PREFIX = 'cereall.';
/** Tych kluczy nie eksportujemy (np. prywatny klucz API). */
const PRIVATE = new Set(['cereall.tmdbKey']);

export function exportData(): string {
  const data: Record<string, unknown> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(PREFIX) || PRIVATE.has(k)) continue;
      const v = localStorage.getItem(k);
      try {
        data[k] = JSON.parse(v ?? 'null');
      } catch {
        data[k] = v;
      }
    }
  } catch {
    /* brak dostępu do pamięci */
  }
  return JSON.stringify({ app: 'cereall', version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

export function importData(json: string): { ok: boolean; count: number; error?: string } {
  try {
    const parsed = JSON.parse(json);
    if (!parsed || parsed.app !== 'cereall' || typeof parsed.data !== 'object') {
      return { ok: false, count: 0, error: 'To nie wygląda na kopię z Cereall.' };
    }
    let count = 0;
    for (const [k, v] of Object.entries(parsed.data as Record<string, unknown>)) {
      if (!k.startsWith(PREFIX) || PRIVATE.has(k)) continue;
      localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      count++;
    }
    return { ok: true, count };
  } catch {
    return { ok: false, count: 0, error: 'Plik jest uszkodzony albo pamięć przeglądarki jest niedostępna.' };
  }
}

export function resetAll() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* nic do zrobienia */
  }
}

export function getOwnTmdbKey(): string {
  try {
    return localStorage.getItem('cereall.tmdbKey') ?? '';
  } catch {
    return '';
  }
}

export function setOwnTmdbKey(key: string) {
  try {
    if (key.trim()) localStorage.setItem('cereall.tmdbKey', key.trim());
    else localStorage.removeItem('cereall.tmdbKey');
  } catch {
    /* ignoruj */
  }
}
