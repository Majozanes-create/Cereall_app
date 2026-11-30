import { useEffect, useRef, useState } from 'react';
import type { Movie, MovieDetails } from '../api/types';
import { getDetails, getImdbRating } from '../api/movies';
import { genreName } from '../data/genres';
import { Poster } from './Poster';
import { library, useLibrary } from '../state/library';
import { useUI } from '../state/ui';
import { rarityOf, RARITY_LABEL } from '../lib/rarity';
import { vibeById } from '../data/vibes';
import { sfx } from '../audio/sfx';
import { bowlBus } from '../state/bowlBus';

const fmtRuntime = (m?: number) => (m ? `${Math.floor(m / 60)} h ${m % 60} min` : null);
const fmtDate = (t: number) => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' });

/** Ocena użytkownika: 1–10 co 0,5, jako rząd „płatków”. */
function MyRating({ value, onChange }: { value: number | undefined; onChange: (v: number | null) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  return (
    <div className="myrating">
      <div className="myrating__row" onPointerLeave={() => setHover(null)} role="radiogroup" aria-label="Moja ocena">
        {Array.from({ length: 10 }, (_, i) => {
          const n = i + 1;
          const fill = shown >= n ? 1 : shown >= n - 0.5 ? 0.5 : 0;
          return (
            <span key={n} className="myrating__cell">
              {[n - 0.5, n].map((v, half) => (
                <button
                  key={v}
                  className={`myrating__half myrating__half--${half ? 'r' : 'l'}`}
                  role="radio"
                  aria-checked={value === v}
                  aria-label={`${v.toString().replace('.', ',')} na 10`}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(v)}
                  onClick={() => onChange(value === v ? null : v)}
                />
              ))}
              <svg viewBox="0 0 24 24" aria-hidden="true" className={`flake flake--${fill === 1 ? 'full' : fill ? 'half' : 'empty'}`}>
                <defs>
                  <clipPath id={`half-${n}`}>
                    <rect x="0" y="0" width="12" height="24" />
                  </clipPath>
                </defs>
                <path className="flake__bg" d="M3 9 C5 3 15 2 20 6 C24 10 22 18 16 21 C10 24 3 20 2 15 Z" />
                <path className="flake__fg" clipPath={fill === 0.5 ? `url(#half-${n})` : undefined} d="M3 9 C5 3 15 2 20 6 C24 10 22 18 16 21 C10 24 3 20 2 15 Z" />
              </svg>
            </span>
          );
        })}
      </div>
      <span className="myrating__value">{shown ? shown.toString().replace('.', ',') : '–'}</span>
    </div>
  );
}

export function MovieSheet({ movie, onClose }: { movie: Movie | null; onClose: () => void }) {
  const ui = useUI();
  const { lib } = useLibrary();
  const [d, setD] = useState<MovieDetails | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [imdb, setImdb] = useState<{ rating: number | null; votes: number | null } | null>(null);
  const [note, setNote] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);
  const vibeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!movie) return;
    setD(null);
    setErr(null);
    setImdb(null);
    setNote('');
    let alive = true;
    getDetails(movie.id)
      .then((x) => {
        if (!alive) return;
        setD(x);
        getImdbRating(x.imdbId).then((r) => alive && setImdb(r));
      })
      .catch((e) => alive && setErr(e instanceof Error ? e.message : 'Nie udało się wczytać filmu.'));
    closeRef.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => {
      alive = false;
      window.removeEventListener('keydown', key);
    };
  }, [movie, onClose]);

  if (!movie) return null;
  const m: Movie = d ?? movie;
  const id = m.id;
  const watched = !!lib.watched[id];
  const onList = !!lib.watchlist[id];
  const isFav = lib.favorite === id;
  const vibes = lib.vibes[id] ?? [];
  const notes = lib.notes[id] ?? [];
  const r = rarityOf(m);
  const genres = d?.genres.length ? d.genres : m.genreIds.map(genreName).filter(Boolean);
  const prov = d?.providers;
  const nowhere = prov && !prov.flatrate.length && !prov.rent.length && !prov.buy.length;

  return (
    <div className="sheet-layer" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <article className={`sheet sheet--${r}`} role="dialog" aria-modal="true" aria-label={m.title}>
        <button ref={closeRef} className="sheet__close" onClick={onClose} aria-label="Zamknij">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M8 9 C14 14 18 18 24 23 M24 8 C18 14 14 18 8 24" />
          </svg>
        </button>

        <div className="sheet__top">
          <div className="sheet__poster">
            <Poster movie={m} />
            <span className={`rarity rarity--${r}`}>{RARITY_LABEL[r]}</span>
          </div>
          <div className="sheet__head">
            <h2>{m.title}</h2>
            {m.originalTitle && m.originalTitle !== m.title && <p className="sheet__orig">{m.originalTitle}</p>}
            <dl className="facts">
              <div>
                <dt>Rok</dt>
                <dd>{m.year ?? '—'}</dd>
              </div>
              {d?.runtime ? (
                <div>
                  <dt>Czas</dt>
                  <dd>{fmtRuntime(d.runtime)}</dd>
                </div>
              ) : null}
              <div>
                <dt>Reżyseria</dt>
                <dd>{d ? d.directors.join(', ') || '—' : '…'}</dd>
              </div>
              <div>
                <dt>Gatunek</dt>
                <dd>{genres.join(', ') || '—'}</dd>
              </div>
              <div>
                <dt>Ocena TMDB</dt>
                <dd>
                  <strong className="score">★ {m.rating ? m.rating.toFixed(1).replace('.', ',') : '–'}</strong>{' '}
                  <span className="muted">({m.votes.toLocaleString('pl-PL')} głosów)</span>
                </dd>
              </div>
              {imdb?.rating ? (
                <div>
                  <dt>Ocena IMDb</dt>
                  <dd>
                    <strong className="score">★ {imdb.rating.toFixed(1).replace('.', ',')}</strong>{' '}
                    {imdb.votes ? <span className="muted">({imdb.votes.toLocaleString('pl-PL')} głosów)</span> : null}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        {err && <p className="sheet__err">Projektor się zaciął: {err}</p>}

        <div className="sheet__actions">
          <button
            className={`chip ${watched ? 'is-on' : ''}`}
            aria-pressed={watched}
            onClick={() => {
              library.toggleWatched(m);
              if (!watched) sfx.ding();
            }}
          >
            {watched ? '✓ Obejrzany' : 'Obejrzany'}
          </button>
          <button
            className={`chip ${onList ? 'is-on' : ''}`}
            aria-pressed={onList}
            onClick={() => {
              library.toggleWatchlist(m);
              sfx.thunk();
            }}
          >
            {onList ? '✓ Do obejrzenia' : 'Do obejrzenia'}
          </button>
          <button
            ref={vibeBtn}
            className="chip"
            onClick={() => {
              const rc = vibeBtn.current!.getBoundingClientRect();
              ui.openVibes(m, { x: rc.left + rc.width / 2, y: rc.top });
            }}
          >
            Vibe {vibes.map((v) => vibeById(v)?.icon).join('')}
          </button>
          <button
            className={`chip ${isFav ? 'is-on' : ''}`}
            aria-pressed={isFav}
            onClick={() => {
              library.setFavorite(isFav ? null : m);
              sfx.clink();
              if (!isFav) bowlBus.emit('heart');
            }}
          >
            {isFav ? '✓ Na honorowym miejscu' : 'Na honorowe miejsce'}
          </button>
        </div>

        {d?.tagline && <p className="sheet__tagline">„{d.tagline}”</p>}
        <p className="sheet__overview">{m.overview || 'Brak opisu po polsku.'}</p>
        {d && d.cast.length > 0 && (
          <p className="sheet__cast">
            <span className="muted">Obsada:</span> {d.cast.join(', ')}
          </p>
        )}

        <section className="sheet__block">
          <h3>Gdzie obejrzeć w Polsce</h3>
          {!d && !err && <p className="muted">Sprawdzam…</p>}
          {prov && prov.flatrate.length > 0 && (
            <ul className="providers">
              {prov.flatrate.map((p) => (
                <li key={p.id} className="provider">
                  {p.logo ? <img src={p.logo} alt="" loading="lazy" /> : null}
                  <span>{p.name}</span>
                </li>
              ))}
            </ul>
          )}
          {prov && !prov.flatrate.length && (prov.rent.length > 0 || prov.buy.length > 0) && (
            <p className="muted">Nie ma w abonamencie. Do wypożyczenia lub kupienia: {[...new Set([...prov.rent, ...prov.buy].map((p) => p.name))].join(', ')}.</p>
          )}
          {nowhere && (
            <p className="hunt">
              <span aria-hidden="true">🔦</span> Poza streamingiem – trzeba zapolować
            </p>
          )}
          {prov && <p className="credit">Dane o dostępności: JustWatch</p>}
        </section>

        <section className="sheet__block">
          <h3>Moja ocena</h3>
          <MyRating
            value={lib.ratings[id]}
            onChange={(v) => {
              library.setRating(m, v);
              if (v) sfx.vibeTone(Math.round(v) - 1);
            }}
          />
        </section>

        <section className="sheet__block">
          <h3>Moje opinie</h3>
          <form
            className="notes__form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!note.trim()) return;
              library.addNote(m, note);
              setNote('');
              sfx.pop();
            }}
          >
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Co o nim myślisz?" rows={2} aria-label="Nowa opinia" />
            <button className="chip" type="submit" disabled={!note.trim()}>
              Zapisz
            </button>
          </form>
          {notes.length > 0 && (
            <ul className="notes">
              {notes.map((n) => (
                <li key={n.at}>
                  <p>{n.text}</p>
                  <span className="muted">{fmtDate(n.at)}</span>
                  <button className="notes__del" onClick={() => library.removeNote(m, n.at)} aria-label="Usuń opinię">
                    usuń
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {d?.imdbId && (
          <a className="sheet__imdb" href={`https://www.imdb.com/title/${d.imdbId}/`} target="_blank" rel="noreferrer">
            Zobacz na IMDb ↗
          </a>
        )}
      </article>
    </div>
  );
}
