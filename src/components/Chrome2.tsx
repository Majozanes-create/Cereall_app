import { useEffect, useState } from 'react';
import { currentMode, detectMode, onModeChange } from '../api/movies';
import { useUI } from '../state/ui';
import { Logo } from './Logo';

/** Plakietka „dane przykładowe”, gdy serwer TMDB jest niedostępny. */
export function ModeBadge() {
  const [mode, setMode] = useState(currentMode());
  useEffect(() => {
    detectMode().then(setMode);
    const off = onModeChange(setMode);
    return () => {
      off();
    };
  }, []);
  if (mode !== 'demo') return null;
  return (
    <span className="mode-badge" title="Serwer TMDB jest niedostępny – pokazuję kilkanaście filmów przykładowych. Po wdrożeniu na Vercel z kluczem TMDB pojawi się cała baza.">
      dane przykładowe
    </span>
  );
}

/** Pasek podstron: wróć + tytuł. */
export function SubBar({ title, onBack }: { title: string; onBack?: () => void }) {
  const ui = useUI();
  return (
    <header className="subbar">
      <button className="chip back" onClick={onBack ?? (() => ui.go('home'))} aria-label="Wróć">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5 L8 12 L15 19" />
        </svg>
        Wróć
      </button>
      <h1>{title}</h1>
      <span className="subbar__logo">
        <Logo small />
      </span>
      <ModeBadge />
    </header>
  );
}
