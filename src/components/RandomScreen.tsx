import { useEffect, useMemo, useRef, useState } from 'react';
import { SubBar } from './Chrome2';
import { Poster } from './Poster';
import { Bowl } from './Bowl';
import { getDetails, getGenres, randomFromDatabase, type RandomFilters } from '../api/movies';
import type { MovieDetails } from '../api/types';
import { useSettings } from '../state/settings';
import { library, useLibrary, moviesIn } from '../state/library';
import { useUI } from '../state/ui';
import { VIBES } from '../data/vibes';
import { genreName } from '../data/genres';
import { rarityOf, RARITY_LABEL } from '../lib/rarity';
import { sfx } from '../audio/sfx';
import { bowlBus } from '../state/bowlBus';

const NOW = new Date().getFullYear();
const MIN_YEAR = 1920;
const KEY = 'cereall.random.v1';

type Source = 'all' | 'watchlist' | 'vibe';
interface Saved extends RandomFilters {
  source: Source;
  vibe: string;
}

function loadSaved(minRating: number): Saved {
  const base: Saved = { source: 'all', vibe: VIBES[0].id, minRating, genreId: null, yearFrom: 1960, yearTo: NOW };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return base;
  }
}

const fmt = (v: number) => v.toFixed(1).replace('.', ',');

export function RandomScreen() {
  const ui = useUI();
  const { settings } = useSettings();
  const { lib } = useLibrary();
  const [f, setF] = useState<Saved>(() => loadSaved(settings.minRating));
  const [genres, setGenres] = useState<{ id: number; name: string }[]>([]);
  const [state, setState] = useState<'idle' | 'spin' | 'done' | 'empty' | 'error'>('idle');
  const [result, setResult] = useState<MovieDetails | null>(null);
  const [err, setErr] = useState('');
  const stageRef = useRef<HTMLElement>(null);
  const reveal = () => {
    if (window.matchMedia('(max-width: 980px)').matches) stageRef.current?.scrollIntoView({ behavior: settings.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  useEffect(() => {
    getGenres().then(setGenres);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(f));
    } catch {
      /* ignoruj */
    }
  }, [f]);

  const set = (p: Partial<Saved>) => setF((x) => ({ ...x, ...p }));

  const localPool = useMemo(() => {
    if (f.source === 'all') return null;
    const list = f.source === 'watchlist' ? moviesIn(lib, 'watchlist') : moviesIn(lib, { vibe: f.vibe });
    return list.filter(
      (m) =>
        m.rating >= f.minRating &&
        (!f.genreId || m.genreIds.includes(f.genreId)) &&
        (m.year === undefined || (m.year >= f.yearFrom && m.year <= f.yearTo)),
    );
  }, [f, lib]);

  const roll = async () => {
    if (state === 'spin') return;
    setState('spin');
    setResult(null);
    sfx.rattle(1.5);
    bowlBus.emit('slosh');
    window.setTimeout(reveal, 30);
    const minWait = new Promise((r) => window.setTimeout(r, settings.reducedMotion ? 300 : 1500));
    try {
      let pick: MovieDetails | null = null;
      if (localPool) {
        const m = localPool[Math.floor(Math.random() * localPool.length)];
        pick = m ? await getDetails(m.id).catch(() => ({ ...m, genres: m.genreIds.map(genreName), directors: [], cast: [], providers: null })) : null;
      } else {
        pick = await randomFromDatabase(f, settings.hideAdult);
      }
      await minWait;
      if (!pick) {
        setState('empty');
        sfx.thunk();
        return;
      }
      setResult(pick);
      setState('done');
      library.pushHistory(pick);
      sfx.ding();
      bowlBus.emit('splash');
    } catch (e) {
      await minWait;
      setErr(e instanceof Error ? e.message : 'Coś poszło nie tak.');
      setState('error');
    }
  };

  const r = result;
  const rar = r ? rarityOf(r) : null;
  const prov = r?.providers;

  return (
    <main className="screen random">
      <SubBar title="Losowanie" />

      <div className="random__layout">
        <section className="panel filters" aria-label="Filtry losowania">
          <div className="field">
            <span className="field__label">Skąd losować</span>
            <div className="seg seg--3" role="radiogroup">
              {(
                [
                  ['all', 'Cała baza'],
                  ['watchlist', 'Do obejrzenia'],
                  ['vibe', 'Z pudełka'],
                ] as [Source, string][]
              ).map(([v, l]) => (
                <button key={v} role="radio" aria-checked={f.source === v} className={f.source === v ? 'is-on' : ''} onClick={() => set({ source: v })}>
                  {l}
                </button>
              ))}
            </div>
            {f.source === 'vibe' && (
              <div className="vibe-pick" role="radiogroup" aria-label="Pudełko">
                {VIBES.map((v) => (
                  <button
                    key={v.id}
                    role="radio"
                    aria-checked={f.vibe === v.id}
                    className={`vchip ${f.vibe === v.id ? 'is-on' : ''}`}
                    style={{ ['--vc' as string]: v.color }}
                    onClick={() => set({ vibe: v.id })}
                  >
                    <span aria-hidden="true">{v.icon}</span> {v.name}
                  </button>
                ))}
              </div>
            )}
            {localPool && (
              <p className="field__note">
                {localPool.length ? `Pasuje filmów: ${localPool.length}` : 'Tu jeszcze nic nie pasuje – dodaj filmy albo poluzuj filtry.'}
              </p>
            )}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="r-min">
              Minimalna ocena <output>{f.minRating ? `≥ ${fmt(f.minRating)}` : 'bez progu'}</output>
            </label>
            <input
              id="r-min"
              type="range"
              className="range"
              min={0}
              max={9}
              step={0.5}
              value={f.minRating}
              style={{ ['--pct' as string]: `${(f.minRating / 9) * 100}%` }}
              onChange={(e) => set({ minRating: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <span className="field__label">
              Lata premiery{' '}
              <output>
                {f.yearFrom}–{f.yearTo}
              </output>
            </span>
            <div className="years">
              <label>
                <span>od</span>
                <input
                  type="range"
                  className="range"
                  min={MIN_YEAR}
                  max={NOW}
                  value={f.yearFrom}
                  style={{ ['--pct' as string]: `${((f.yearFrom - MIN_YEAR) / (NOW - MIN_YEAR)) * 100}%` }}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    set({ yearFrom: v, yearTo: Math.max(v, f.yearTo) });
                  }}
                  aria-label="Rok od"
                />
              </label>
              <label>
                <span>do</span>
                <input
                  type="range"
                  className="range"
                  min={MIN_YEAR}
                  max={NOW}
                  value={f.yearTo}
                  style={{ ['--pct' as string]: `${((f.yearTo - MIN_YEAR) / (NOW - MIN_YEAR)) * 100}%` }}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    set({ yearTo: v, yearFrom: Math.min(v, f.yearFrom) });
                  }}
                  aria-label="Rok do"
                />
              </label>
            </div>
          </div>

          <div className="field">
            <span className="field__label">Gatunek</span>
            <div className="genres" role="radiogroup" aria-label="Gatunek">
              <button role="radio" aria-checked={!f.genreId} className={`gchip ${!f.genreId ? 'is-on' : ''}`} onClick={() => set({ genreId: null })}>
                Wszystkie
              </button>
              {genres.map((g) => (
                <button key={g.id} role="radio" aria-checked={f.genreId === g.id} className={`gchip ${f.genreId === g.id ? 'is-on' : ''}`} onClick={() => set({ genreId: g.id })}>
                  {g.name}
                </button>
              ))}
            </div>
          </div>

          <button className="chip roll" onClick={roll} disabled={state === 'spin'}>
            {state === 'spin' ? 'Sypie się…' : state === 'done' ? 'Sypnij jeszcze raz' : 'Sypnij film!'}
          </button>
        </section>

        <section ref={stageRef} className={`panel stage stage--${state}`} aria-live="polite" aria-busy={state === 'spin'}>
          {state === 'idle' && (
            <div className="stage__idle">
              <Bowl className="stage__bowl" milk={0.4} label="Pusta miska czeka na losowanie" />
              <p>Ustaw filtry i sypnij. Wylosowany film wpadnie prosto do miski.</p>
            </div>
          )}

          {state === 'spin' && (
            <div className="spin" aria-label="Losowanie trwa">
              <div className="spin__reel">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className="spin__card" style={{ ['--i' as string]: i }} />
                ))}
              </div>
            </div>
          )}

          {state === 'empty' && (
            <div className="stage__idle">
              <p className="stage__big">Nic nie pasuje</p>
              <p>Poluzuj trochę ocenę, lata albo gatunek i spróbuj jeszcze raz.</p>
            </div>
          )}

          {state === 'error' && (
            <div className="stage__idle">
              <p className="stage__big">Projektor się zaciął</p>
              <p className="muted">{err}</p>
            </div>
          )}

          {state === 'done' && r && rar && (
            <article className={`result result--${rar}`}>
              <button className="result__poster" onClick={() => ui.openMovie(r)} aria-label={`Otwórz kartę: ${r.title}`}>
                <Poster movie={r} />
                <span className={`rarity rarity--${rar}`}>{RARITY_LABEL[rar]}</span>
              </button>
              <div className="result__info">
                <h2>{r.title}</h2>
                {r.originalTitle && r.originalTitle !== r.title && <p className="sheet__orig">{r.originalTitle}</p>}
                <dl className="facts">
                  <div>
                    <dt>Rok</dt>
                    <dd>{r.year ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Reżyseria</dt>
                    <dd>{r.directors.join(', ') || '—'}</dd>
                  </div>
                  <div>
                    <dt>Gatunek</dt>
                    <dd>{(r.genres.length ? r.genres : r.genreIds.map(genreName)).join(', ') || '—'}</dd>
                  </div>
                  <div>
                    <dt>Ocena</dt>
                    <dd>
                      <strong className="score">★ {fmt(r.rating)}</strong> <span className="muted">TMDB, {r.votes.toLocaleString('pl-PL')} głosów</span>
                    </dd>
                  </div>
                  {r.runtime ? (
                    <div>
                      <dt>Czas</dt>
                      <dd>
                        {Math.floor(r.runtime / 60)} h {r.runtime % 60} min
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt>Gdzie</dt>
                    <dd>
                      {!prov
                        ? '—'
                        : prov.flatrate.length
                          ? prov.flatrate.map((p) => p.name).join(', ')
                          : prov.rent.length || prov.buy.length
                            ? 'tylko wypożyczenie / zakup'
                            : '🔦 poza streamingiem – trzeba zapolować'}
                    </dd>
                  </div>
                </dl>
                <p className="result__overview">{r.overview || 'Brak opisu po polsku.'}</p>
                <div className="sp-row">
                  <button className="chip chip--hot" onClick={() => ui.openMovie(r)}>
                    Szczegóły
                  </button>
                  <button
                    className={`chip ${lib.watchlist[r.id] ? 'is-on' : ''}`}
                    onClick={() => {
                      library.toggleWatchlist(r);
                      sfx.thunk();
                    }}
                  >
                    {lib.watchlist[r.id] ? '✓ Do obejrzenia' : 'Do obejrzenia'}
                  </button>
                  <button
                    className={`chip ${lib.watched[r.id] ? 'is-on' : ''}`}
                    onClick={() => {
                      library.toggleWatched(r);
                      sfx.ding();
                    }}
                  >
                    {lib.watched[r.id] ? '✓ Obejrzany' : 'Obejrzany'}
                  </button>
                </div>
              </div>
            </article>
          )}
        </section>
      </div>
    </main>
  );
}
