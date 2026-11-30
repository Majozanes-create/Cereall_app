import { useState } from 'react';
import { SubBar } from './Chrome2';
import { MovieCard } from './MovieCard';
import { useLibrary, moviesIn } from '../state/library';
import { useUI } from '../state/ui';
import { VIBES } from '../data/vibes';
import { sfx } from '../audio/sfx';

interface Box {
  id: string;
  name: string;
  icon: string;
  color: string;
  hint: string;
  list: 'watched' | 'watchlist' | { vibe: string };
}

const BOXES: Box[] = [
  { id: 'watchlist', name: 'Do obejrzenia', icon: '⏳', color: '#d9cdb8', hint: 'czeka na swój wieczór', list: 'watchlist' },
  { id: 'watched', name: 'Obejrzane', icon: '✓', color: '#7d7068', hint: 'już przeżute', list: 'watched' },
  ...VIBES.map((v) => ({ id: v.id, name: v.name, icon: v.icon, color: v.color, hint: v.hint, list: { vibe: v.id } as const })),
];

function Cassette({ box, count, onOpen, i }: { box: Box; count: number; onOpen: () => void; i: number }) {
  return (
    <button className="cassette" onClick={onOpen} style={{ ['--vc' as string]: box.color, ['--t' as string]: `${[-1.5, 1, -0.5, 1.4, -1, 0.6][i % 6]}deg` }} aria-label={`${box.name}: ${count} filmów`}>
      <span className="cassette__label">
        <span className="cassette__icon" aria-hidden="true">
          {box.icon}
        </span>
        <span className="cassette__name">{box.name}</span>
      </span>
      <span className="cassette__window" aria-hidden="true">
        <i />
        <i />
      </span>
      <span className="cassette__foot">
        <span className="cassette__count">{count}</span>
        <span className="cassette__hint">{box.hint}</span>
      </span>
    </button>
  );
}

export function ShelfScreen({ initialBox }: { initialBox?: string }) {
  const ui = useUI();
  const { lib } = useLibrary();
  const [open, setOpen] = useState<string | null>(initialBox ?? null);
  const box = BOXES.find((b) => b.id === open);

  if (box) {
    const list = moviesIn(lib, box.list);
    return (
      <main className="screen shelf">
        <SubBar title={`${box.icon} ${box.name}`} onBack={() => (setOpen(null), sfx.thunk())} />
        <div className="shelf__boxhead">
          <p className="muted">{box.hint}</p>
          {list.length > 1 && box.id !== 'watched' && (
            <button
              className="chip"
              onClick={() => {
                try {
                  const prev = JSON.parse(localStorage.getItem('cereall.random.v1') || '{}');
                  const source = typeof box.list === 'string' ? (box.list === 'watchlist' ? 'watchlist' : 'all') : 'vibe';
                  localStorage.setItem('cereall.random.v1', JSON.stringify({ ...prev, source, vibe: typeof box.list === 'string' ? prev.vibe : box.list.vibe, minRating: 0, genreId: null, yearFrom: 1920 }));
                } catch {
                  /* ignoruj */
                }
                ui.go('random');
              }}
            >
              Losuj z tego pudełka
            </button>
          )}
        </div>
        {list.length ? (
          <div className="grid shelf__grid">
            {list.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <p className="empty__big">Pusto, same okruszki…</p>
            <p className="muted">
              {typeof box.list === 'string'
                ? 'Otwórz dowolny film i oznacz go przyciskiem na karcie.'
                : 'Przytrzymaj dowolny plakat (albo kliknij „Vibe” na karcie filmu) i wybierz to pudełko.'}
            </p>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="screen shelf">
      <SubBar title="Moje pudełka" />
      <p className="shelf__intro muted">Każda kaseta to pudełko. Filmy wrzucasz do nich, przytrzymując plakat.</p>
      <div className="shelf__rack">
        {BOXES.map((b, i) => (
          <Cassette
            key={b.id}
            box={b}
            i={i}
            count={moviesIn(lib, b.list).length}
            onOpen={() => {
              setOpen(b.id);
              sfx.pop();
            }}
          />
        ))}
      </div>
    </main>
  );
}
