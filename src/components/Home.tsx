import { useEffect, useRef, useState } from 'react';
import { Bowl } from './Bowl';
import { Poster } from './Poster';
import { MovieCard } from './MovieCard';
import { sfx } from '../audio/sfx';
import { useLibrary } from '../state/library';
import { useUI } from '../state/ui';
import { useSettings } from '../state/settings';
import { searchMovies } from '../api/movies';
import type { Movie } from '../api/types';
import { VIBES } from '../data/vibes';
import { Logo } from './Logo';
import { ModeBadge } from './Chrome2';

function greeting(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'Dzień dobry';
  if (h >= 12 && h < 18) return 'Dobre popołudnie';
  if (h >= 18 && h < 23) return 'Dobry wieczór';
  return 'Nocny seans?';
}

/** Wyszukiwanie z wynikami na żywo (opóźnienie 320 ms). */
function useSearch() {
  const { settings } = useSettings();
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Movie[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setRes(null);
      setErr(null);
      setBusy(false);
      return;
    }
    setBusy(true);
    let alive = true;
    const t = window.setTimeout(() => {
      searchMovies(term, settings.hideAdult)
        .then((r) => {
          if (!alive) return;
          setRes(r);
          setErr(null);
          if (r.length) sfx.rustle();
        })
        .catch((e) => alive && setErr(e instanceof Error ? e.message : 'Błąd wyszukiwania'))
        .finally(() => alive && setBusy(false));
    }, 320);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [q, settings.hideAdult]);

  return { q, setQ, res, busy, err, open: q.trim().length >= 2 };
}
type SearchState = ReturnType<typeof useSearch>;

function SearchForm({ s, inputRef }: { s: SearchState; inputRef: React.RefObject<HTMLInputElement | null> }) {
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        inputRef.current?.blur();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="M15.5 15.5 L21 21" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        value={s.q}
        onChange={(e) => s.setQ(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && s.setQ('')}
        placeholder="Szukaj filmu, np. Lśnienie"
        aria-label="Szukaj filmu"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
      />
      {s.q && (
        <button type="button" className="search__clear" onClick={() => s.setQ('')} aria-label="Wyczyść">
          ×
        </button>
      )}
    </form>
  );
}

function SearchResults({ s }: { s: SearchState }) {
  const { res, busy, err } = s;
  return (
    <section className="results" aria-live="polite" aria-busy={busy}>
      <div className="results__head">
        <h2>{busy ? 'Szukam w misce…' : res ? (res.length ? `Znalezione: ${res.length}` : 'Nic nie wpadło do miski') : ''}</h2>
        <button className="chip" onClick={() => s.setQ('')}>
          Zamknij
        </button>
      </div>
      {err && <p className="results__err">Projektor się zaciął: {err}</p>}
      {busy && !res && (
        <div className="loading-flakes" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      )}
      {res && res.length === 0 && !busy && <p className="muted">Spróbuj innego tytułu, oryginalnej nazwy albo nazwiska reżysera.</p>}
      {res && res.length > 0 && (
        <div className="grid">
          {res.slice(0, 24).map((m) => (
            <MovieCard key={m.id} movie={m} />
          ))}
        </div>
      )}
      {res && res.length > 0 && <p className="hint">Przytrzymaj plakat, żeby wrzucić film do pudełka vibe’ów.</p>}
    </section>
  );
}

/** Pudełko płatków z pytajnikiem – wejście do losowania. */
function CerealBox() {
  return (
    <svg viewBox="0 0 220 260" className="obj__svg" aria-hidden="true">
      <ellipse cx="112" cy="246" rx="86" ry="10" className="obj__shadow" />
      {/* boczna ścianka */}
      <path d="M150 52 L190 38 L194 226 L154 240 Z" className="cbox__side" />
      {/* klapki */}
      <path d="M36 54 L60 18 L150 30 L150 52 Z" className="cbox__flap" />
      <path d="M150 52 L176 12 L190 38 Z" className="cbox__flap cbox__flap--2" />
      {/* przód */}
      <path d="M30 56 L150 52 L154 240 L34 244 Z" className="cbox__front" />
      <path d="M44 84 L138 80 L140 196 L46 200 Z" className="cbox__label" />
      <text x="92" y="168" textAnchor="middle" className="cbox__q">
        ?
      </text>
      <path d="M52 214 L136 211" className="cbox__line" />
      {/* wysypujące się płatki */}
      <g className="cbox__flakes">
        <path d="M84 14 C86 6 98 4 102 10 C106 16 100 22 94 22 C88 22 82 20 84 14 Z" className="fl fl--a" />
        <circle cx="122" cy="6" r="7" className="fl fl--b" />
        <circle cx="62" cy="2" r="6" className="fl fl--c" />
      </g>
    </svg>
  );
}

/** Regał z kasetami VHS – wejście do pudełek. */
function VhsShelf({ counts }: { counts: number[] }) {
  const tapes = [...VIBES.map((v) => v.color), '#d9cdb8', '#7d7068'];
  return (
    <svg viewBox="0 0 260 260" className="obj__svg" aria-hidden="true">
      <ellipse cx="130" cy="248" rx="112" ry="9" className="obj__shadow" />
      <path d="M16 20 L244 14 L246 244 L14 248 Z" className="shelf__back" />
      {[0, 1].map((row) => (
        <g key={row}>
          {tapes.slice(row * 5, row * 5 + 5).map((c, i) => {
            const idx = row * 5 + i;
            const x = 30 + i * 42;
            const y = row ? 140 : 30;
            const out = idx === 2 || idx === 8;
            const tilt = idx === 4 ? -7 : idx === 6 ? 5 : 0;
            return (
              <g key={idx} transform={`translate(${x + (out ? 0 : 0)} ${y}) rotate(${tilt} 17 92)`} className={`tape ${out ? 'tape--out' : ''}`}>
                <rect width="34" height="92" rx="3" style={{ fill: c }} className="tape__body" />
                <rect x="6" y="12" width="22" height="46" rx="2" className="tape__label" />
                <path d="M10 24 h14 M10 32 h10 M10 40 h12" className="tape__lines" />
                {counts[idx] > 0 && <circle cx="17" cy="74" r="6" className="tape__dot" />}
              </g>
            );
          })}
          <path d={`M14 ${row ? 234 : 124} L246 ${row ? 230 : 120} L246 ${row ? 244 : 134} L14 ${row ? 248 : 138} Z`} className="shelf__plank" />
        </g>
      ))}
    </svg>
  );
}

export function Home({ entering }: { entering: boolean }) {
  const ui = useUI();
  const { lib, counts, favorite } = useLibrary();
  const searchRef = useRef<HTMLInputElement>(null);
  const search = useSearch();
  const tapeCounts = [...VIBES.map((v) => Object.values(lib.vibes).filter((x) => x.includes(v.id)).length), counts.watched, counts.watchlist];
  const recent = lib.history.map((id) => lib.movies[id]).filter(Boolean).slice(0, 8);

  return (
    <main className={`home ${entering ? 'home--enter' : ''}`}>
      <header className="topbar">
        <Logo />
        <SearchForm s={search} inputRef={searchRef} />
        <ModeBadge />
      </header>

      {search.open && <SearchResults s={search} />}

      {!search.open && (
        <>
      <section className="hello">
        <p className="eyebrow">{greeting()}</p>
        <h1>Co dziś leci w projektorze?</h1>
      </section>

      <section className="wall" aria-label="Pokój">
        <button
          className="obj obj--frame"
          onClick={() => {
            if (favorite) ui.openMovie(favorite);
            else {
              searchRef.current?.focus();
              sfx.pop();
            }
          }}
          aria-label={favorite ? `Ulubiony film: ${favorite.title}. Otwórz kartę.` : 'Pusta rama na ulubiony film. Wyszukaj film, żeby go tu powiesić.'}
        >
          <span className="frame__lamp" aria-hidden="true">
            <svg viewBox="0 0 80 40">
              <path d="M8 30 L20 6 L60 6 L72 30 Z" />
              <path d="M36 6 V0 M44 6 V0" />
            </svg>
          </span>
          <span className="frame__cone" aria-hidden="true" />
          <span className="frame">
            <span className="frame__mat">
              {favorite ? (
                <Poster movie={favorite} ring={false} />
              ) : (
                <span className="frame__empty" aria-hidden="true">
                  <svg viewBox="0 0 64 64">
                    <circle cx="32" cy="32" r="22" />
                    <circle cx="32" cy="32" r="4" />
                    {[0, 72, 144, 216, 288].map((a) => (
                      <circle key={a} cx={32 + 12 * Math.cos((a * Math.PI) / 180)} cy={32 + 12 * Math.sin((a * Math.PI) / 180)} r="4.5" />
                    ))}
                  </svg>
                </span>
              )}
            </span>
          </span>
          <span className="plaque plaque--brass">{favorite ? favorite.title : 'Pusta rama'}</span>
          <span className="obj__hint">{favorite ? 'Ulubiony teraz' : 'Znajdź film i powieś go tutaj'}</span>
        </button>

        <button className="obj obj--box" onClick={() => ui.go('random')} aria-label="Losuj film">
          <CerealBox />
          <span className="plaque">Losuj</span>
          <span className="obj__hint">ocena, gatunek, lata</span>
        </button>

        <button className="obj obj--shelf" onClick={() => ui.go('shelf')} aria-label="Moje pudełka: vibe'y, obejrzane i do obejrzenia">
          <VhsShelf counts={tapeCounts} />
          <span className="plaque">Moje pudełka</span>
          <span className="obj__hint">
            {counts.watched} obejrzanych · {counts.watchlist} do obejrzenia
          </span>
        </button>
      </section>

      {recent.length > 0 && (
        <section className="strip" aria-label="Ostatnio wylosowane">
          <h2>Ostatnio wylosowane</h2>
          <div className="strip__track">
            {recent.map((m) => (
              <MovieCard key={m.id} movie={m} compact />
            ))}
          </div>
        </section>
      )}

        </>
      )}

      <Bowl className="corner-bowl" label="Miska płatków w rogu ekranu" />
    </main>
  );
}
