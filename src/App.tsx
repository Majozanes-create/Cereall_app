import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StartScreen } from './components/StartScreen';
import { SettingsPanel } from './components/SettingsPanel';
import { Home } from './components/Home';
import { RandomScreen } from './components/RandomScreen';
import { ShelfScreen } from './components/ShelfScreen';
import { MovieSheet } from './components/MovieSheet';
import { VibeBar, type VibeBarState } from './components/VibeBar';
import { Atmosphere, Hamburger, MilkWave } from './components/Chrome';
import { useSettings } from './state/settings';
import { UIContext, type Screen, type UI } from './state/ui';
import type { Movie } from './api/types';
import { detectMode } from './api/movies';
import { sfx } from './audio/sfx';
import { bowlBus } from './state/bowlBus';

const CLICKABLE = 'button, a[href], [role="button"], [role="switch"], [role="radio"], select, summary';

export function App() {
  const { settings } = useSettings();
  const [screen, setScreen] = useState<Screen>(settings.skipIntro ? 'home' : 'start');
  const [box, setBox] = useState<string | undefined>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wave, setWave] = useState(0);
  const [entering, setEntering] = useState(false);
  const [sheet, setSheet] = useState<Movie | null>(null);
  const [vibes, setVibes] = useState<VibeBarState | null>(null);
  const lastHover = useRef<Element | null>(null);

  useEffect(() => {
    void detectMode();
  }, []);

  // globalne chrupanie przy klikaniu i szelest przy najeżdżaniu
  useEffect(() => {
    const down = (e: PointerEvent) => {
      sfx.unlock();
      const el = (e.target as Element | null)?.closest(CLICKABLE);
      if (!el || el.classList.contains('start') || el.closest('.vibebar')) return;
      sfx.crunch();
      bowlBus.emit('bounce');
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = (e.target as Element | null)?.closest(CLICKABLE);
      if (el && el !== lastHover.current && !el.classList.contains('start')) sfx.rustle();
      lastHover.current = el ?? null;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      sfx.unlock();
      const el = (e.target as Element | null)?.closest(CLICKABLE);
      if (el && !el.classList.contains('start')) sfx.crunch();
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointerover', over, true);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointerover', over, true);
      document.removeEventListener('keydown', key, true);
    };
  }, []);

  /** Przejście jak przełączenie slajdu w projektorze. */
  const flick = useCallback((next: Screen) => {
    setScreen(next);
    setEntering(true);
    window.setTimeout(() => setEntering(false), 900);
  }, []);

  const ui = useMemo<UI>(
    () => ({
      go: (s, opts) => {
        setSheet(null);
        setVibes(null);
        setBox(opts?.box);
        if (s === 'start') {
          setWave((w) => w + 1);
          sfx.pour(0.9);
          window.setTimeout(() => setScreen('start'), settings.reducedMotion ? 150 : 620);
          return;
        }
        sfx.projector(0.5);
        flick(s);
      },
      openMovie: (m) => {
        setVibes(null);
        setSheet(m);
        sfx.pop();
      },
      openVibes: (m, at) => setVibes({ movie: m, x: at.x, y: at.y, key: Date.now() }),
    }),
    [flick, settings.reducedMotion],
  );

  const toggleSettings = useCallback(() => {
    setSettingsOpen((o) => {
      if (!o) sfx.pop();
      else sfx.thunk();
      return !o;
    });
  }, []);
  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
    sfx.thunk();
  }, []);
  const closeSheet = useCallback(() => setSheet(null), []);
  const closeVibes = useCallback(() => setVibes(null), []);

  return (
    <UIContext.Provider value={ui}>
      <div className={`app app--${screen}`}>
        {screen === 'start' && <StartScreen onEnter={() => flick('home')} />}
        {screen !== 'start' && (
          <div className={`stage-wrap ${entering ? 'is-entering' : ''}`} key={screen + (box ?? '')}>
            {screen === 'home' && <Home entering={false} />}
            {screen === 'random' && <RandomScreen />}
            {screen === 'shelf' && <ShelfScreen initialBox={box} />}
          </div>
        )}
        <MovieSheet movie={sheet} onClose={closeSheet} />
        <VibeBar state={vibes} onClose={closeVibes} />
        <Hamburger open={settingsOpen} onClick={toggleSettings} />
        <SettingsPanel
          open={settingsOpen}
          onClose={closeSettings}
          onReplayIntro={() => {
            setSettingsOpen(false);
            ui.go('start');
          }}
        />
        <MilkWave run={wave} />
        <Atmosphere />
      </div>
    </UIContext.Provider>
  );
}
