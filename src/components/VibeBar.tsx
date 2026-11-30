import { useEffect, useRef, useState } from 'react';
import type { Movie } from '../api/types';
import { VIBES } from '../data/vibes';
import { library, useLibrary } from '../state/library';
import { sfx } from '../audio/sfx';
import { bowlBus } from '../state/bowlBus';

export interface VibeBarState {
  movie: Movie;
  x: number;
  y: number;
  key: number;
}

/** Pasek vibe'ów jak reakcje na Facebooku: przesuń palec/kursor i puść albo stuknij ikonę. */
export function VibeBar({ state, onClose }: { state: VibeBarState | null; onClose: () => void }) {
  const { lib } = useLibrary();
  const [hover, setHover] = useState<string | null>(null);
  const [fly, setFly] = useState<{ icon: string; x: number; y: number; text: string; k: number } | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<string | null>(null);

  const assign = (vibeId: string, el?: Element | null) => {
    if (!state) return;
    const idx = VIBES.findIndex((v) => v.id === vibeId);
    const v = VIBES[idx];
    const added = library.toggleVibe(state.movie, vibeId);
    sfx.vibeTone(idx);
    if (added) bowlBus.emit('bounce');
    const r = (el ?? barRef.current)?.getBoundingClientRect();
    if (r) setFly({ icon: v.icon, x: r.left + r.width / 2, y: r.top, text: `${added ? 'Wrzucono do' : 'Wyjęto z'}: ${v.name}`, k: Date.now() });
    onClose();
  };

  useEffect(() => {
    if (!state) return;
    sfx.blips(VIBES.length);
    setHover(null);
    hoverRef.current = null;
    try {
      navigator.vibrate?.(12);
    } catch {
      /* iOS nie obsługuje wibracji */
    }
    const under = (x: number, y: number) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('[data-vibe]');
    const move = (e: PointerEvent) => {
      const el = under(e.clientX, e.clientY);
      const id = el?.dataset.vibe ?? null;
      if (id !== hoverRef.current) {
        hoverRef.current = id;
        setHover(id);
        if (id) sfx.rustle();
      }
    };
    const up = (e: PointerEvent) => {
      const el = under(e.clientX, e.clientY);
      if (el?.dataset.vibe) assign(el.dataset.vibe, el);
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('keydown', key);
    window.setTimeout(() => barRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }), 50);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('keydown', key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.key]);

  useEffect(() => {
    if (!fly) return;
    const id = window.setTimeout(() => setFly(null), 1400);
    return () => window.clearTimeout(id);
  }, [fly]);

  const active = state ? lib.vibes[state.movie.id] ?? [] : [];
  const W = Math.min(VIBES.length * 52 + 20, window.innerWidth - 16);
  const left = state ? Math.max(8, Math.min(window.innerWidth - W - 8, state.x - W / 2)) : 0;
  const top = state ? Math.max(8 + 40, state.y - 74) : 0;

  return (
    <>
      {state && (
        <div className="vibebar-layer" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
          <div
            ref={barRef}
            className="vibebar"
            style={{ left, top, width: W }}
            role="dialog"
            aria-label={`Vibe dla: ${state.movie.title}`}
            key={state.key}
          >
            {VIBES.map((v, i) => (
              <button
                key={v.id}
                data-vibe={v.id}
                className={`vibebar__btn ${hover === v.id ? 'is-hover' : ''} ${active.includes(v.id) ? 'is-on' : ''}`}
                style={{ animationDelay: `${i * 35}ms`, ['--vc' as string]: v.color }}
                onClick={(e) => assign(v.id, e.currentTarget)}
                aria-pressed={active.includes(v.id)}
                aria-label={v.name}
              >
                <span className="vibebar__icon">{v.icon}</span>
                <span className="vibebar__name">{v.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {fly && (
        <div className="vibefly" key={fly.k} style={{ left: fly.x, top: fly.y }} aria-live="polite">
          <span className="vibefly__icon">{fly.icon}</span>
          <span className="vibefly__text">{fly.text}</span>
        </div>
      )}
    </>
  );
}
